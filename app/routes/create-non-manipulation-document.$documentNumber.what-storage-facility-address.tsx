import * as React from "react";
import {
  redirect,
  useActionData,
  useLoaderData,
  useSearchParams,
  type ActionFunction,
  type LoaderFunction,
} from "react-router";

import isEmpty from "lodash/isEmpty";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import setApiMock from "tests/msw/helpers/setApiMock";
import { BackToProgressLink, ErrorSummary, Main, Title } from "~/components";
import { AddAddressForm, ExporterPostcodeLookUp, SelectAddress } from "~/composite-components";
import { apiCallFailed } from "~/communication.server";
import { displayErrorTransformedMessages, getStorageFacilityAddressOne, scrollToId } from "~/helpers";
import { useScrollOnPageLoad } from "~/hooks";
import {
  addManualExporterAddress,
  createCSRFToken,
  getBearerTokenForRequest,
  getCountries,
  handleManualAddressErrors,
  hasLookUpAddressError,
  isCancelAddAddress,
  isGetAddress,
  postCodeLookUp,
  updateStorageDocumentFacility,
  validateCSRFToken,
} from "~/.server";
import { commitSession, getSessionFromRequest } from "~/sessions.server";
import type {
  Exporter,
  ExporterAddressButtonType,
  ExporterAddressProps,
  ExporterAddressStep,
  IActionData,
  ICountry,
  IError,
  IErrorsTransformed,
  IExporter,
  ILookUpAddress,
  ILookUpAddressDetails,
  StorageFacility,
} from "~/types";

function matchesSelectedCountry(c: ICountry, selectedCountry: string): boolean {
  return (
    !isEmpty(c.officialCountryName) &&
    !isEmpty(selectedCountry) &&
    c.officialCountryName.toLowerCase() === selectedCountry.toLowerCase()
  );
}

const addStorageFacilityUri = (documentNumber: string | undefined) =>
  `/create-non-manipulation-document/${documentNumber}/add-storage-facility`;

// nextUri (e.g. check-your-information) is carried on the query string so it survives each step of the
// address wizard and can be handed back to add-storage-facility.
const withNextUri = (uri: string, nextUri?: string | null): string =>
  isEmpty(nextUri) ? uri : `${uri}?nextUri=${encodeURIComponent(nextUri as string)}`;

export const loader: LoaderFunction = async ({ request, params }) => {
  /* istanbul ignore next */
  setApiMock(request.url);

  const { documentNumber } = params;
  const session = await getSessionFromRequest(request);
  const shouldUpdateSession = !session.has("csrf");

  if (shouldUpdateSession) {
    session.set("csrf", await createCSRFToken(request));
  }

  const currentStep = session.get("currentStep");
  const postcode = session.get("postcode");
  const addressOne = session.get("addressOne");

  // Parallelise countries reference-data with the postcode lookup when a postcode
  // is already in the session — both are independent network calls.
  const actionUri = withNextUri(
    `/create-non-manipulation-document/${documentNumber}/what-storage-facility-address`,
    new URL(request.url).searchParams.get("nextUri")
  );
  const [countries, lookupResponse] = await Promise.all([
    getCountries("GB"),
    isEmpty(postcode) ? Promise.resolve(null as ILookUpAddress | null) : postCodeLookUp(postcode),
  ]);

  if (!isEmpty(postcode) && lookupResponse) {
    const postcodeaddresses: ILookUpAddressDetails[] = Array.isArray(lookupResponse.data) ? lookupResponse.data : [];
    const postcodeaddress: ILookUpAddressDetails | undefined = postcodeaddresses.find(
      (address: ILookUpAddressDetails) => address.address_line === addressOne
    );

    if (shouldUpdateSession) {
      return new Response(
        JSON.stringify({
          documentNumber,
          currentStep,
          postcode,
          postcodeaddress,
          postcodeaddresses,
          countries,
          actionUri,
          csrf: session.get("csrf"),
        }),
        {
          headers: {
            "Content-Type": "application/json",
            "Set-Cookie": await commitSession(session),
          },
        }
      );
    }

    return new Response(
      JSON.stringify({
        documentNumber,
        currentStep,
        postcode,
        postcodeaddress,
        postcodeaddresses,
        countries,
        actionUri,
        csrf: session.get("csrf"),
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
  }

  if (shouldUpdateSession) {
    return new Response(
      JSON.stringify({
        documentNumber,
        csrf: session.get("csrf"),
        currentStep,
        countries,
        actionUri,
      }),
      {
        headers: {
          "Content-Type": "application/json",
          "Set-Cookie": await commitSession(session),
        },
      }
    );
  }

  return new Response(
    JSON.stringify({
      documentNumber,
      csrf: session.get("csrf"),
      currentStep,
      countries,
      actionUri,
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
};

export const action: ActionFunction = async ({ request, params }) => {
  const bearerToken = await getBearerTokenForRequest(request);
  const form = await request.formData();
  const { documentNumber } = params;
  const nextUri = new URL(request.url).searchParams.get("nextUri");

  const buttonClicked = form.get("_action") as ExporterAddressButtonType;
  const session = await getSessionFromRequest(request);
  const formData: StorageFacility = {
    facilityName: "",
    facilityAddressOne: form.get("selectaddress") as string,
    facilityBuildingNumber: form.get("buildingNumber") as string,
    facilitySubBuildingName: form.get("subBuildingName") as string,
    facilityBuildingName: form.get("buildingName") as string,
    facilityStreetName: form.get("streetName") as string,
    facilityCounty: form.get("county") as string,
    facilityCountry: form.get("country") as string,
    facilityTownCity: form.get("townCity") as string,
    facilityPostcode: form.get("postcode") as string,
  };

  const isValid = await validateCSRFToken(request, form);
  if (!isValid) return redirect("/forbidden");

  session.unset("currentStep");
  session.unset("postcode");
  session.unset("addressOne");
  session.unset("csrf");

  const csrf = await createCSRFToken(request);
  let currentStep: ExporterAddressStep = "searchPostCode";

  if (buttonClicked === "findaddress") {
    currentStep = "selectedAddress";

    session.set("currentStep", currentStep);
    session.set("postcode", formData.facilityPostcode);
    session.set("csrf", csrf);
    const updatedSession = await commitSession(session);

    const response: ILookUpAddress = await postCodeLookUp(formData.facilityPostcode);
    const postcodeaddresses: ILookUpAddressDetails[] = response.data;

    if (hasLookUpAddressError(response)) {
      return apiCallFailed(response.errors);
    }

    return new Response(JSON.stringify({ postcodeaddresses, currentStep, postcode: formData.facilityPostcode, csrf }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": updatedSession,
      },
    });
  }

  if (isGetAddress(buttonClicked, formData.facilityAddressOne)) {
    currentStep = "selectedAddress";
    session.set("currentStep", currentStep);
    session.set("postcode", formData.facilityPostcode);
    session.set("csrf", csrf);
    const updatedSession = await commitSession(session);

    const errors: IErrorsTransformed = {
      addressError: {
        key: "addressError",
        message: "commonLookupAddressPageErrorSelectedAddress",
      },
    };
    const response: ILookUpAddress = await postCodeLookUp(formData.facilityPostcode);
    const postcodeaddresses: ILookUpAddressDetails[] = response.data;

    return new Response(
      JSON.stringify({ errors, currentStep, postcode: formData.facilityPostcode, postcodeaddresses, csrf }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Set-Cookie": updatedSession,
        },
      }
    );
  } else if (buttonClicked === "getaddress") {
    currentStep = "manualAddress";

    session.set("currentStep", currentStep);
    session.set("postcode", formData.facilityPostcode);
    session.set("addressOne", formData.facilityAddressOne);
    session.set("csrf", csrf);

    const updatedSession = await commitSession(session);
    const countries: ICountry[] = await getCountries();
    const response: ILookUpAddress = await postCodeLookUp(formData.facilityPostcode);
    const postcodeaddresses: ILookUpAddressDetails[] = response.data;
    const postcodeaddress: ILookUpAddressDetails | undefined = postcodeaddresses.find(
      (address: ILookUpAddressDetails) => address.address_line === formData.facilityAddressOne
    );

    return new Response(
      JSON.stringify({ currentStep, postcode: formData.facilityPostcode, postcodeaddress, countries, csrf }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Set-Cookie": updatedSession,
        },
      }
    );
  }

  if (buttonClicked === "changelink") {
    session.set("currentStep", currentStep);
    session.set("postcode", formData.facilityPostcode);
    session.set("csrf", csrf);
    const updatedSession = await commitSession(session);

    return new Response(JSON.stringify({ postcode: formData.facilityPostcode, currentStep, csrf }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": updatedSession,
      },
    });
  }

  if (isCancelAddAddress(buttonClicked)) {
    session.set("currentStep", currentStep);
    session.set("csrf", csrf);
    session.unset("postcode");
    const updatedSession = await commitSession(session);

    return redirect(withNextUri(addStorageFacilityUri(documentNumber), nextUri), {
      headers: { "Set-Cookie": updatedSession },
    });
  }

  if (buttonClicked === "navigateToManualAddress") {
    currentStep = "manualAddress";
    session.set("currentStep", currentStep);
    session.set("csrf", csrf);
    session.unset("postcode");
    const updatedSession = await commitSession(session);
    const countries = await getCountries();

    // Manual entry always starts from a blank form, never pre-filled from a previously saved address.
    const postcodeaddress: ILookUpAddressDetails = {
      building_number: "",
      sub_building_name: "",
      building_name: "",
      street_name: "",
      city: "",
      county: "",
      postCode: "",
      country: countries.find((c) => c.isoCodeAlpha2 === "GB")?.officialCountryName,
    };

    return new Response(JSON.stringify({ currentStep, postcodeaddress: postcodeaddress, countries, csrf }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": updatedSession,
      },
    });
  }

  if (buttonClicked === "continueManualAddress") {
    currentStep = "manualAddress";
    session.unset("postcode");
    session.set("currentStep", currentStep);
    session.set("csrf", csrf);
    const selectedCountry = form.get("country") as string;
    const countries: ICountry[] = await getCountries();
    const countryData: ICountry = countries.find((c: ICountry) => matchesSelectedCountry(c, selectedCountry)) ?? {
      officialCountryName: "",
    };

    const lookUpAddress: ILookUpAddressDetails = {
      building_number: formData.facilityBuildingNumber,
      sub_building_name: formData.facilitySubBuildingName,
      building_name: formData.facilityBuildingName,
      street_name: formData.facilityStreetName,
      county: formData.facilityCounty,
      country: formData.facilityCountry,
      city: formData.facilityTownCity,
      postCode: formData.facilityPostcode,
    };

    formData["facilityAddressOne"] = getStorageFacilityAddressOne(lookUpAddress);

    const payload: Exporter = {
      addressOne: formData.facilityAddressOne,
      addressType: "storageFacility",
      subBuildingName: formData.facilitySubBuildingName,
      buildingNumber: formData.facilityBuildingNumber,
      buildingName: formData.facilityBuildingName,
      streetName: formData.facilityStreetName,
      townCity: formData.facilityTownCity,
      county: formData.facilityCounty,
      postcode: formData.facilityPostcode,
      country: formData.facilityCountry,
    };

    const manualAddress: IExporter = await addManualExporterAddress(bearerToken, documentNumber, payload, countryData);
    const unauthorised = manualAddress.unauthorised as boolean;

    if (unauthorised) {
      session.unset("csrf");
      session.unset("currentStep");
      session.unset("facilityName");
      session.unset("postcode");

      return redirect("/forbidden", {
        headers: { "Set-Cookie": await commitSession(session) },
      });
    }

    const errors: IError[] = manualAddress.errors as IError[];

    const errorResponse = await handleManualAddressErrors(errors, currentStep, lookUpAddress, csrf, session);

    if (errorResponse) return errorResponse;

    await updateStorageDocumentFacility(
      bearerToken,
      documentNumber,
      `/create-non-manipulation-document/${documentNumber}/what-storage-facility-address`,
      false,
      undefined,
      {
        ...formData,
        // A manually entered facility replaces the previous one, so its name (blank in formData) and
        // approval number must not survive; both are collected again on add-storage-facility-details.
        facilityApprovalNumber: "",
      }
    );

    session.unset("currentStep");
    const updatedSession = await commitSession(session);

    return redirect(withNextUri(addStorageFacilityUri(documentNumber), nextUri), {
      headers: { "Set-Cookie": updatedSession },
    });
  }
};

const WhatFacilityAddress = () => {
  const { t } = useTranslation(["addStorageFacilityDetails", "common"]);
  const {
    documentNumber,
    countries,
    currentStep: loaderStep,
    postcode: loaderPostcode,
    postcodeaddresses: loaderPostcodeaddresses,
    csrf,
    actionUri,
  } = useLoaderData<ExporterAddressProps>();

  const {
    postcode: actionPostcode,
    errors,
    csrf: actionCsrf,
    currentStep: actionStep,
    postcodeaddress,
    postcodeaddresses: actionPostcodeaddress,
  } = useActionData<IActionData>() ?? {
    errors: {},
    currentStep: "",
    postcodeaddresses: [],
    postcode: "",
  };
  const errorsTransformed = errors as IErrorsTransformed;
  const [searchParams] = useSearchParams();

  const currentStep: ExporterAddressStep = actionStep || loaderStep;
  const postcodeaddresses = loaderPostcode ? loaderPostcodeaddresses : actionPostcodeaddress;
  const postcode = actionPostcode || loaderPostcode;

  useEffect(() => {
    if (!isEmpty(errors)) {
      scrollToId("errorIsland");
    }
  }, [errors]);

  useScrollOnPageLoad();

  const renderStepComponent = () => {
    switch (currentStep) {
      case "selectedAddress":
        return (
          <SelectAddress
            postcode={postcode}
            errors={errors}
            postcodeaddresses={postcodeaddresses}
            actionUri={actionUri}
            csrf={actionCsrf ?? csrf}
          />
        );
      case "manualAddress":
        return (
          <AddAddressForm
            postcodeaddress={postcodeaddress}
            errors={errors}
            countries={countries}
            actionUri={actionUri}
            csrf={actionCsrf ?? csrf}
            journey="storageNotes"
          />
        );
      default:
        return (
          <ExporterPostcodeLookUp postcode={postcode} errors={errors} actionUri={actionUri} csrf={actionCsrf ?? csrf} />
        );
    }
  };

  return (
    <Main backUrl={withNextUri(addStorageFacilityUri(documentNumber), searchParams.get("nextUri"))}>
      {!isEmpty(errors) && <ErrorSummary errors={displayErrorTransformedMessages(errorsTransformed)} />}
      <div className="govuk-grid-row">
        <div className="govuk-grid-column-full">
          <Title className="govuk-!-margin-bottom-6" title={t("sdWhatStorageFacilityText")} />
        </div>
      </div>
      {renderStepComponent()}
      <div className="govuk-grid-row">
        <div className="govuk-grid-column-full">
          <BackToProgressLink
            progressUri="/create-non-manipulation-document/:documentNumber/progress"
            documentNumber={documentNumber}
          />
        </div>
      </div>
    </Main>
  );
};

export default WhatFacilityAddress;
