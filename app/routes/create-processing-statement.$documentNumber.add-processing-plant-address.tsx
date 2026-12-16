import * as React from "react";
import { Main, Title, BackToProgressLink, ErrorSummary, SecureForm } from "~/components";
import { useTranslation } from "react-i18next";
import { Button, BUTTON_TYPE } from "@capgeminiuk/dcx-react-library";
import { useActionData, useLoaderData, redirect, type LoaderFunction, type ActionFunction } from "react-router";

import { route } from "routes-gen";
import {
  getBearerTokenForRequest,
  validateCSRFToken,
  postCodeLookUp,
  createCSRFToken,
  getCountries,
  isCancelAddAddress,
  getProcessingStatement,
  validateResponseData,
  isGetAddress,
  updateProcessingStatement,
  handleManualAddressErrors,
  addManualExporterAddress,
  hasLookUpAddressError,
} from "~/.server";
import isEmpty from "lodash/isEmpty";
import { displayErrorTransformedMessages, getAddressOne, getCountryData } from "~/helpers";
import { ButtonGroup, WhatExportersAddress } from "~/composite-components";
import { commitSession, getSessionFromRequest } from "~/sessions.server";
import { apiCallFailed } from "~/communication.server";
import type {
  ErrorResponse,
  ExporterAddressButtonType,
  ExporterAddressStep,
  ICountry,
  ILookUpAddress,
  ILookUpAddressDetails,
  ProcessingStatement,
  IErrorsTransformed,
  IError,
  IExporter,
  Exporter,
} from "~/types";
import setApiMock from "tests/msw/helpers/setApiMock";
import { createResponseData } from "~/helpers/addressLookup";

type loaderPlantAddress = {
  documentNumber: string;
  plantAddressOne?: string;
  plantBuildingNumber?: string;
  plantSubBuildingName?: string;
  plantBuildingName?: string;
  plantStreetName?: string;
  plantCounty?: string;
  plantCountry?: string;
  plantTownCity?: string;
  plantPostcode: string;
  nextUri?: string;
  csrf: string;
  currentStep?: ExporterAddressStep;
  postcode?: string;
  postcodeaddress?: ILookUpAddressDetails;
  postcodeaddresses?: ILookUpAddressDetails[];
  countries?: ICountry[];
};

export const loader: LoaderFunction = async ({ request, params }) => {
  /* istanbul ignore next */
  setApiMock(request.url);

  const { documentNumber } = params;
  const url = new URL(request.url);
  const nextUri = url.searchParams.get("nextUri") ?? "";

  // Fetch bearer token and session in parallel — both only need the immutable request.
  const [plantAddressBearerToken, session] = await Promise.all([
    getBearerTokenForRequest(request),
    getSessionFromRequest(request),
  ]);

  const shouldUpdateSession = !session.has("csrf");

  if (shouldUpdateSession) {
    session.set("csrf", await createCSRFToken(request));
  }

  const currentStep = session.get("currentStep");
  const postcode = session.get("postcode");
  const hasPostcode = isEmpty(postcode) === false;
  const addressOne = session.get("addressOne");

  // Parallelise all independent network calls: processing statement, countries reference
  // data, and (when a postcode is already in the session) the address lookup.
  const [processingStatement, countries, lookupResponse] = await Promise.all([
    getProcessingStatement(plantAddressBearerToken, documentNumber),
    getCountries("GB"),
    isEmpty(postcode) ? Promise.resolve(null as ILookUpAddress | null) : postCodeLookUp(postcode),
  ]);

  validateResponseData(processingStatement);

  const processingStatementData = processingStatement as ProcessingStatement;

  let responseData;

  if (hasPostcode && lookupResponse) {
    const postcodeaddresses: ILookUpAddressDetails[] = Array.isArray(lookupResponse.data) ? lookupResponse.data : [];
    const postcodeaddress: ILookUpAddressDetails | undefined = postcodeaddresses.find(
      (address: ILookUpAddressDetails) => address.address_line === addressOne
    );

    responseData = {
      ...createResponseData(documentNumber, session, countries, processingStatementData, {
        postcode,
        currentStep,
        postcodeaddress,
        postcodeaddresses,
      }),
      nextUri,
    };
  } else {
    responseData = {
      ...createResponseData(documentNumber, session, countries, processingStatementData),
      nextUri,
    };
  }

  if (shouldUpdateSession) {
    return new Response(JSON.stringify(responseData), {
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": await commitSession(session),
      },
    });
  }

  return new Response(JSON.stringify(responseData), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};

export const action: ActionFunction = async ({ request, params }): Promise<Response | ErrorResponse> => {
  const { documentNumber } = params;
  const plantAddressBearerToken = await getBearerTokenForRequest(request);
  const form = await request.formData();
  const session = await getSessionFromRequest(request);
  const buttonClicked = form.get("_action") as ExporterAddressButtonType;
  const plantAddressFormData = {
    plantSubBuildingName: form.get("subBuildingName") as string,
    plantBuildingName: form.get("buildingName") as string,
    plantBuildingNumber: form.get("buildingNumber") as string,
    plantAddressOne: form.get("selectaddress") as string,
    plantStreetName: form.get("streetName") as string,
    plantTownCity: form.get("townCity") as string,
    plantPostcode: form.get("postcode") as string,
    plantCounty: form.get("county") as string,
    plantCountry: form.get("country") as string,
  };

  const isValidToken = await validateCSRFToken(request, form);
  if (!isValidToken) return redirect("/forbidden");

  const csrf = await createCSRFToken(request);
  let plantAddressCurrentStep: ExporterAddressStep = "searchPostCode";

  // Handle findaddress action
  if (buttonClicked === "findaddress") {
    plantAddressCurrentStep = "selectedAddress";
    const updatedSession = await updateSessionAndCommit(
      session,
      { currentStep: plantAddressCurrentStep, postcode: plantAddressFormData.plantPostcode, csrf },
      ["currentStep", "postcode", "addressOne"]
    );

    const { response, postcodeaddresses } = await handlePostcodeLookup(plantAddressFormData.plantPostcode);

    if (hasLookUpAddressError(response)) {
      return apiCallFailed(response.errors);
    }

    return createJsonResponse(
      {
        postcodeaddresses,
        currentStep: plantAddressCurrentStep,
        postcode: plantAddressFormData.plantPostcode,
        csrf,
      },
      { "Set-Cookie": updatedSession }
    );
  }

  // Handle address selection error
  if (isGetAddress(buttonClicked, plantAddressFormData.plantAddressOne)) {
    plantAddressCurrentStep = "selectedAddress";
    const updatedSession = await updateSessionAndCommit(
      session,
      { currentStep: plantAddressCurrentStep, postcode: plantAddressFormData.plantPostcode, csrf },
      ["currentStep", "postcode", "addressOne"]
    );

    const errors: IErrorsTransformed = {
      addressError: {
        key: "addressError",
        message: "commonLookupAddressPageErrorSelectedAddress",
      },
    };
    const { postcodeaddresses } = await handlePostcodeLookup(plantAddressFormData.plantPostcode);

    return createJsonResponse(
      {
        errors,
        currentStep: plantAddressCurrentStep,
        postcode: plantAddressFormData.plantPostcode,
        postcodeaddresses,
        csrf,
      },
      { "Set-Cookie": updatedSession }
    );
  }

  // Handle getaddress action
  if (buttonClicked === "getaddress") {
    plantAddressCurrentStep = "manualAddress";
    const updatedSession = await updateSessionAndCommit(
      session,
      {
        currentStep: plantAddressCurrentStep,
        postcode: plantAddressFormData.plantPostcode,
        addressOne: plantAddressFormData.plantPostcode,
        csrf,
      },
      ["currentStep", "postcode", "addressOne"]
    );

    const countries: ICountry[] = await getCountries("GB");
    const { postcodeaddress } = await handlePostcodeLookup(
      plantAddressFormData.plantPostcode,
      plantAddressFormData.plantAddressOne
    );

    return createJsonResponse(
      {
        currentStep: plantAddressCurrentStep,
        postcode: plantAddressFormData.plantAddressOne,
        postcodeaddress,
        countries,
        csrf,
      },
      { "Set-Cookie": updatedSession }
    );
  }

  // Handle changelink action
  if (buttonClicked === "changelink") {
    const updatedSession = await updateSessionAndCommit(session, {
      currentStep: plantAddressCurrentStep,
      postcode: plantAddressFormData.plantPostcode,
      csrf,
    });

    return createJsonResponse(
      {
        postcode: plantAddressFormData.plantPostcode,
        currentStep: plantAddressCurrentStep,
      },
      { "Set-Cookie": updatedSession }
    );
  }

  // Handle cancel action
  if (isCancelAddAddress(buttonClicked)) {
    const updatedSession = await updateSessionAndCommit(session, { currentStep: plantAddressCurrentStep, csrf }, [
      "postcode",
    ]);

    return redirect(route("/create-processing-statement/:documentNumber/progress", { documentNumber }), {
      headers: { "Set-Cookie": updatedSession },
    });
  }

  // Handle navigate to manual address
  if (buttonClicked === "navigateToManualAddress") {
    plantAddressCurrentStep = "manualAddress";
    const updatedSession = await updateSessionAndCommit(session, { currentStep: plantAddressCurrentStep, csrf }, [
      "postcode",
    ]);

    const [countries, existingStatement] = await Promise.all([
      getCountries("GB"),
      getProcessingStatement(plantAddressBearerToken, documentNumber),
    ]);
    const ps = existingStatement as ProcessingStatement;
    const postcodeaddress: ILookUpAddressDetails = {
      building_number: ps.plantBuildingNumber ?? "",
      sub_building_name: ps.plantSubBuildingName ?? "",
      building_name: ps.plantBuildingName ?? "",
      street_name: ps.plantStreetName ?? "",
      city: ps.plantTownCity ?? "",
      county: ps.plantCounty ?? "",
      postCode: ps.plantPostcode ?? "",
      country: ps.plantCountry ?? countries.find((c) => c.isoCodeAlpha2 === "GB")?.officialCountryName,
    };

    return createJsonResponse(
      {
        currentStep: plantAddressCurrentStep,
        postcodeaddress,
        countries,
        csrf,
      },
      { "Set-Cookie": updatedSession }
    );
  }

  // Handle continue manual address
  if (buttonClicked === "continueManualAddress") {
    return await handleContinueManualAddress(
      session,
      form,
      plantAddressFormData,
      plantAddressBearerToken,
      documentNumber,
      csrf
    );
  }

  // Handle go to add address
  if (form.get("_action") === "goToAddAddress") {
    const updatedSession = await updateSessionAndCommit(session, {}, ["currentStep", "postcode"]);
    const nextUriValue = form.get("nextUri");

    // Extract nextUri from request URL as fallback
    const url = new URL(request.url);
    const nextUriFromUrl = url.searchParams.get("nextUri") ?? "";

    // Use form value if available, otherwise use URL param
    const nextUri = (nextUriValue as string) || nextUriFromUrl;

    // Build redirect URL - preserve nextUri if it exists
    let redirectUrl = route("/create-processing-statement/:documentNumber/what-processing-plant-address", {
      documentNumber,
    });

    if (nextUri) {
      redirectUrl += `?nextUri=${encodeURIComponent(nextUri)}`;
    }

    return redirect(redirectUrl, { headers: { "Set-Cookie": updatedSession } });
  }

  // Handle default actions (save as draft, continue)
  return await handleDefaultActions(form, session, plantAddressBearerToken, documentNumber);
};

const createJsonResponse = (data: any, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

const updateSessionAndCommit = async (
  session: any,
  updates: { currentStep?: ExporterAddressStep; postcode?: string; addressOne?: string; csrf?: string },
  unsetKeys: string[] = []
) => {
  // Unset specified keys
  unsetKeys.forEach((key) => session.unset(key));

  // Set new values
  Object.entries(updates).forEach(([key, value]) => {
    if (value !== undefined) {
      session.set(key, value);
    }
  });

  return await commitSession(session);
};

const handlePostcodeLookup = async (postcode: string, selectedAddress?: string) => {
  const response: ILookUpAddress = await postCodeLookUp(postcode);
  const postcodeaddresses: ILookUpAddressDetails[] = response.data;
  const postcodeaddress: ILookUpAddressDetails | undefined = selectedAddress
    ? postcodeaddresses.find((address: ILookUpAddressDetails) => address.address_line === selectedAddress)
    : undefined;

  return { response, postcodeaddresses, postcodeaddress };
};

const handleContinueManualAddress = async (
  session: any,
  form: FormData,
  plantAddressFormData: any,
  plantAddressBearerToken: string,
  documentNumber: string | undefined,
  csrf: string
) => {
  const plantAddressCurrentStep: ExporterAddressStep = "manualAddress";
  session.unset("postcode");
  session.set("currentStep", plantAddressCurrentStep);
  session.set("csrf", csrf);
  const selectedCountry = form.get("country") as string;
  const countries: ICountry[] = await getCountries("GB");
  const countryData: ICountry = getCountryData(countries, selectedCountry);

  const lookUpAddress: ILookUpAddressDetails = {
    building_number: plantAddressFormData.plantBuildingNumber,
    sub_building_name: plantAddressFormData.plantSubBuildingName,
    building_name: plantAddressFormData.plantBuildingName,
    street_name: plantAddressFormData.plantStreetName,
    city: plantAddressFormData.plantTownCity,
  };

  plantAddressFormData["plantAddressOne"] = getAddressOne(lookUpAddress) ?? "";

  const payload: Exporter = {
    addressOne: plantAddressFormData.plantAddressOne,
    addressType: "processingPlant",
    buildingName: plantAddressFormData.plantBuildingName,
    buildingNumber: plantAddressFormData.plantBuildingNumber,
    country: plantAddressFormData.plantCountry,
    county: plantAddressFormData.plantCounty,
    streetName: plantAddressFormData.plantStreetName,
    subBuildingName: plantAddressFormData.plantSubBuildingName,
    townCity: plantAddressFormData.plantTownCity,
    postcode: plantAddressFormData.plantPostcode,
  };

  const manualAddress: IExporter = await addManualExporterAddress(
    plantAddressBearerToken,
    documentNumber,
    payload,
    countryData
  );
  const errors: IError[] = manualAddress.errors as IError[];
  const unauthorised = manualAddress.unauthorised as boolean;

  if (unauthorised) {
    session.unset("currentStep");
    session.unset("postcode");
    session.unset("csrf");

    return redirect("/forbidden", {
      headers: { "Set-Cookie": await commitSession(session) },
    });
  }

  const errorResponse = await handleManualAddressErrors(errors, plantAddressCurrentStep, lookUpAddress, csrf, session);
  if (errorResponse) return errorResponse;

  await updateProcessingStatement(
    plantAddressBearerToken,
    documentNumber,
    {
      ...plantAddressFormData,
    },
    route("/create-processing-statement/:documentNumber/what-processing-plant-address", { documentNumber }),
    undefined,
    false
  );

  session.unset("currentStep");
  const updatedSession = await commitSession(session);

  return redirect(
    route("/create-processing-statement/:documentNumber/add-processing-plant-address", {
      documentNumber,
    }),
    {
      headers: { "Set-Cookie": updatedSession },
    }
  );
};

const handleDefaultActions = async (
  form: FormData,
  session: any,
  plantAddressBearerToken: string,
  documentNumber: string | undefined
) => {
  const nextUri = form.get("nextUri") as string;
  const isDraft = form.get("_action") === "saveAsDraft";
  const saveToRedisIfErrors = isDraft;

  const errorResponse = await updateProcessingStatement(
    plantAddressBearerToken,
    documentNumber,
    {},
    route("/create-processing-statement/:documentNumber/add-processing-plant-address", { documentNumber }),
    undefined,
    saveToRedisIfErrors
  );

  if (isDraft) {
    return redirect(route("/create-processing-statement/processing-statements"), {
      headers: { "Set-Cookie": await commitSession(session) },
    });
  }

  if (errorResponse) {
    return errorResponse;
  }

  // If user came from check-your-information and all other sections are complete,
  // return to check-your-information instead of proceeding to health certificate
  if (!isEmpty(nextUri) && nextUri.includes("/check-your-information")) {
    return redirect(nextUri, {
      headers: {
        "Set-Cookie": await commitSession(session),
      },
    });
  }

  const defaultRedirect = isEmpty(nextUri)
    ? route("/create-processing-statement/:documentNumber/add-processing-plant-details", { documentNumber })
    : nextUri;

  return redirect(defaultRedirect, {
    headers: {
      "Set-Cookie": await commitSession(session),
    },
  });
};

const AddProcessingPlantAddress = () => {
  const { t } = useTranslation(["addProcessingPlantAddress", "common"]);
  const { documentNumber, plantAddressOne, plantTownCity, plantPostcode, nextUri, csrf } =
    useLoaderData<loaderPlantAddress>();
  const actionData = useActionData<{ errors?: any }>();

  const { errors = {} } = actionData ?? {};
  const hasAddress = !isEmpty(plantAddressOne) && !isEmpty(plantPostcode);

  return hasAddress ? (
    <Main
      backUrl={route("/create-processing-statement/:documentNumber/add-processing-plant-details", {
        documentNumber,
      })}
    >
      {!isEmpty(errors) && <ErrorSummary errors={displayErrorTransformedMessages(errors)} />}
      <div className="govuk-grid-row">
        <div className="govuk-grid-column-full">
          <SecureForm method="post" csrf={csrf}>
            <Title title={`${t("psAddProcessingPlantAddressDetailsAddressText")}`} />
            <p>
              {plantAddressOne}
              <br />
              {plantTownCity}
              <br />
              {plantPostcode}
            </p>
            <div className="govuk-button-group">
              <Button
                id="goToAddAddress"
                label={t("commonWhatExportersAddressChangeLink", { ns: "common" })}
                visuallyHiddenText={{
                  text: t("psChangeProcessingPlantAddressHiddenText", { ns: "addProcessingPlantAddress" }),
                  className: "govuk-visually-hidden",
                }}
                className="govuk-button govuk-button--secondary"
                type={BUTTON_TYPE.SUBMIT}
                data-module="govuk-button"
                name="_action"
                //@ts-ignore
                value="goToAddAddress"
                data-testid="goToAddAddress-button"
              />
            </div>
            <br />
            <ButtonGroup />
            <input type="hidden" name="nextUri" value={nextUri} />
          </SecureForm>
          <BackToProgressLink
            progressUri="/create-processing-statement/:documentNumber/progress"
            documentNumber={documentNumber}
          />
        </div>
      </div>
    </Main>
  ) : (
    <WhatExportersAddress
      journey="processingStatement"
      title={t("psProcessingPlantAddressWhatIsProcessingPlantAddress", { ns: "addProcessingPlantAddress" })}
    />
  );
};

export default AddProcessingPlantAddress;
