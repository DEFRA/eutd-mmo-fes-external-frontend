import * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Details, FormInput, ErrorPosition, Button, BUTTON_TYPE } from "@capgeminiuk/dcx-react-library";
import { redirect, useActionData, useLoaderData, type LoaderFunction, type ActionFunction } from "react-router";

import isEmpty from "lodash/isEmpty";
import { useTranslation } from "react-i18next";
import { route } from "routes-gen";
import setApiMock from "tests/msw/helpers/setApiMock";
import { AutocompleteFormField, BackToProgressLink, ErrorSummary, Main, SecureForm, Title } from "~/components";
import { displayErrorMessagesInOrder, scrollToId } from "~/helpers";
import { getSessionFromRequest } from "~/sessions.server";
import {
  getBearerTokenForRequest,
  getProcessingStatement,
  validateResponseData,
  updateProcessingStatement,
  instanceOfUnauthorised,
  getProductDescription,
  getCommodities,
  updateProcessingStatementProducts,
  createCSRFToken,
  validateCSRFToken,
} from "~/.server";
import type {
  CodeAndDescription,
  ErrorResponse,
  IUnauthorised,
  LabelAndValue,
  ProcessingStatement,
  ProcessingStatementProduct,
} from "~/types";
import { ButtonGroup } from "~/composite-components";
import { getEnv } from "~/env.server";
import classNames from "classnames";
import { useIsHydrated } from "~/hooks";
import { json } from "~/communication.server";
import moment from "moment";

type loaderConsignmentDetails = {
  documentNumber: string;
  productId?: string;
  commodityCode?: string;
  description?: string;
  nextUri?: string;
  lang?: string;
  commodityCodes: LabelAndValue[];
  productDescriptionMaxLength: number;
  isEditing: boolean;
  csrf: string;
};

const normaliseWhitespace = (value: string): string => value.replaceAll(/\s+/g, " ").trim();
const isValueEmpty = (value?: string): boolean => normaliseWhitespace(value ?? "") === "";

// AutocompleteFormField submits the raw label string (e.g. &gt;) but the API returns unencoded (>); decode before comparing.
const decodeHtmlEntities = (value: string): string =>
  value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");

const resolveCommodityCodeFromInput = (value: string, commodities: CodeAndDescription[]): string => {
  const decodedValue = decodeHtmlEntities(normaliseWhitespace(value));
  if (!decodedValue) return "";

  const selectedCommodity = commodities.find((commodity) => {
    const optionLabel = `${commodity.code} - ${commodity.description}`;
    return optionLabel === decodedValue || commodity.code === decodedValue;
  });

  return selectedCommodity?.code ?? "";
};

const getCommodityCodeLabel = (commodityCodes: LabelAndValue[], currentCommodityCode?: string): string =>
  commodityCodes.find((autoCompleteOption) => autoCompleteOption.value === currentCommodityCode)?.label ?? "";

const getCommodityCodeOptions = (commodityCodes: LabelAndValue[], isHydrated: boolean): string[] => {
  const labels = commodityCodes.map(({ label }) => label);

  if (isHydrated) {
    return labels;
  }

  return ["", ...labels];
};

const isFocusWithinEditablePair = (element: EventTarget | Element | null, wrapper: HTMLElement | null): boolean =>
  element instanceof Node && !!wrapper?.contains(element);

// Helper to build valid product data, clearing any fields that failed validation
const getValidProductData = async (
  validationResponse: Response | ErrorResponse | undefined,
  productId: string,
  commodityCode: string,
  commodityDescription: string
): Promise<Partial<ProcessingStatementProduct>> => {
  const fullData = { id: productId, commodityCode, description: commodityDescription };

  if (!validationResponse || !(validationResponse instanceof Response)) {
    return fullData;
  }

  const responseData = await validationResponse.clone().json();
  const errorKeys: string[] = responseData?.errors ? Object.keys(responseData.errors) : [];
  const invalidFieldNames = new Set(errorKeys.map((k) => (k === "consignmentDescription" ? "description" : k)));

  // Use "" (empty string) instead of null for invalid fields: the backend Joi schema
  // accepts "" to clear a string field but rejects null — sending null causes the entire
  // save call to fail, which means even valid fields are lost ("not saving anything").
  let filteredCommodityCode: string = commodityCode;
  /* istanbul ignore else */
  if (invalidFieldNames.has("commodityCode")) {
    filteredCommodityCode = "";
  }

  let filteredDescription: string = commodityDescription;
  /* istanbul ignore else */
  if (invalidFieldNames.has("description")) {
    filteredDescription = "";
  }

  return {
    ...fullData,
    commodityCode: filteredCommodityCode,
    description: filteredDescription,
  } as unknown as Partial<ProcessingStatementProduct>;
};

// Helper function to handle save as draft action
const handleSaveAsDraft = async (
  bearerToken: string,
  documentNumber: string | undefined,
  productId: string,
  commodityCode: string,
  commodityDescription: string,
  validationResponse: Response | ErrorResponse | undefined
): Promise<Response> => {
  const dataToSave = await getValidProductData(validationResponse, productId, commodityCode, commodityDescription);

  await updateProcessingStatementProducts(bearerToken, documentNumber, dataToSave, productId, true);

  return redirect(route("/create-processing-statement/processing-statements"));
};

const addConsignmentDetailsActionHandler = (
  documentNumber: string | undefined,
  processingStatement: ProcessingStatement | IUnauthorised,
  nextUri: string
): Response => {
  if (instanceOfUnauthorised(processingStatement)) {
    return redirect("/forbidden");
  }

  const id =
    Array.isArray(processingStatement.catches) && processingStatement.catches.length > 0
      ? processingStatement.catches[0]._id
      : "";

  // Build redirect URL with nextUri parameter if provided
  const baseUrl = `/create-processing-statement/${documentNumber}/add-catch-details/${id}`;
  const redirectUri = isEmpty(nextUri) ? baseUrl : `${baseUrl}?nextUri=${encodeURIComponent(nextUri)}`;

  return redirect(redirectUri);
};

export const loader: LoaderFunction = async ({ request, params }) => {
  /* istanbul ignore next */
  setApiMock(request.url);

  const ENV = getEnv();

  const { documentNumber } = params;
  const productId = params["*"] ?? "";
  const bearerToken = await getBearerTokenForRequest(request);
  const url = new URL(request.url);
  const nextUri = url.searchParams.get("nextUri") ?? "";
  const lang = url.searchParams.get("lng");
  const processingStatement: ProcessingStatement | IUnauthorised = await getProcessingStatement(
    bearerToken,
    documentNumber
  );

  const session = await getSessionFromRequest(request);
  session.unset(`documentNumber-${documentNumber}`);
  session.unset(`copyDocumentAcknowledged-${documentNumber}`);
  session.unset(`copyDocument-${documentNumber}`);

  const csrf = await createCSRFToken(request);
  session.set("csrf", csrf);

  if (instanceOfUnauthorised(processingStatement)) {
    return redirect("/forbidden");
  }

  validateResponseData(processingStatement);

  const commodities: CodeAndDescription[] = await getCommodities();

  const { currentProductDescription } = getProductDescription(processingStatement?.products, productId);
  const productDescriptionMaxLength: number = Number.parseInt(ENV.MAXIMUM_PRODUCT_DESCRIPTION_LENGTH);

  return json(
    {
      documentNumber,
      productId: currentProductDescription?.id,
      commodityCode: currentProductDescription?.commodityCode,
      description: (currentProductDescription?.description ?? "").replaceAll(/\s+/g, " ").trim(),
      products: processingStatement?.products ?? [],
      nextUri,
      lang,
      commodityCodes: Array.isArray(commodities)
        ? commodities.map((commodityCode: CodeAndDescription) => ({
            label: `${commodityCode.code} - ${commodityCode.description}`,
            value: commodityCode.code,
            description: commodityCode.description,
          }))
        : [],
      productDescriptionMaxLength,
      isEditing: currentProductDescription !== undefined,
      csrf,
    },
    session
  );
};

export const action: ActionFunction = async ({ request, params }): Promise<Response | ErrorResponse> => {
  const { documentNumber } = params;
  const bearerToken = await getBearerTokenForRequest(request);

  const form = await request.formData();
  const { _action, ...values } = Object.fromEntries(form);
  const nextUri = form.get("nextUri") as string;
  const isDraft = form.get("_action") === "saveAsDraft";
  const saveAndContinue = form.get("_action") === "saveAndContinue";
  const isRemove = form.get("_action") === "remove";

  const productId = isEmpty(values["productId"])
    ? documentNumber + "-" + moment.utc().unix()
    : (values["productId"] as string);
  const commodityDescription = normaliseWhitespace((values["consignmentDescription"] as string) ?? "");
  const commodityInput = normaliseWhitespace((values["commodityCode"] as string) ?? "");

  const isValid = await validateCSRFToken(request, form);
  if (!isValid) return redirect("/forbidden");

  if (isRemove) {
    return redirect(`/create-processing-statement/${documentNumber}/remove-product/${productId}`);
  }

  const commodities = await getCommodities();
  const commodityCode = resolveCommodityCodeFromInput(commodityInput, commodities);

  // First validation pass – always validate without saving so we can inspect errors
  const validationResponse = await updateProcessingStatementProducts(
    bearerToken,
    documentNumber,
    {
      id: productId,
      commodityCode,
      description: commodityDescription,
    },
    productId,
    false // saveToRedisIfErrors = false (validate only)
  );

  if (saveAndContinue) {
    if (validationResponse instanceof Response) {
      return validationResponse;
    }

    const redirectUri = isEmpty(nextUri)
      ? `/create-processing-statement/${documentNumber}/add-catch-details/${productId}`
      : nextUri;

    return redirect(redirectUri);
  }

  if (isDraft) {
    return handleSaveAsDraft(
      bearerToken,
      documentNumber,
      productId,
      commodityCode,
      commodityDescription,
      validationResponse
    );
  }

  const response = await updateProcessingStatement(
    bearerToken,
    documentNumber,
    {},
    `/create-processing-statement/${documentNumber}/add-consignment-details`,
    undefined,
    false // saveToRedisIfErrors = false
  );

  if (response) {
    return response;
  }

  // FIO-7801 - Scenario 1 - Add Catch type page going forward with at least 1 catch added
  // FI0-7801 - Scenario 2 - Add Catch type page going forward with no catches added
  const processingStatement: ProcessingStatement | IUnauthorised = await getProcessingStatement(
    bearerToken,
    documentNumber
  );

  return addConsignmentDetailsActionHandler(documentNumber, processingStatement, nextUri);
};

const AddConsignmentDetailsIndex = () => {
  const { t } = useTranslation(["addConsignmentDetails", "common", "errorsText", "whatAreYouExporting"]);
  const {
    documentNumber,
    commodityCode,
    description,
    nextUri,
    lang,
    commodityCodes,
    productDescriptionMaxLength,
    productId,
    isEditing,
    csrf,
  } = useLoaderData<loaderConsignmentDetails>();
  const isHydrated = useIsHydrated();
  const actionData = useActionData<{ errors?: any }>() ?? {};
  const { errors = {} } = actionData;
  const [selectedCommodityCode, setSelectedCommodityCode] = useState<string | undefined>(
    getCommodityCodeLabel(commodityCodes, commodityCode)
  );
  const [currentProductDescription, setCurrentProductDescription] = useState<string | undefined>(description ?? "");
  const descriptionInputRef = useRef<HTMLInputElement>(null);
  const editablePairWrapperRef = useRef<HTMLDivElement>(null);
  const [isEditablePairUnlocked, setIsEditablePairUnlocked] = useState(false);
  const hasValidationErrors = !isEmpty(errors);
  const hasDescriptionValue = !isValueEmpty(currentProductDescription);
  const hasCommodityCodeValue = !isValueEmpty(selectedCommodityCode);

  // Locked only once hydrated (no-JS users cannot unlock it) and never while field errors need correcting.
  const isEditablePairLockActive = isHydrated && isEditing && !hasValidationErrors && !isEditablePairUnlocked;
  // An empty field never locks, so typing into it is never interrupted.
  const isDescriptionLocked = isEditablePairLockActive && hasDescriptionValue;
  const isCommodityCodeLocked = isEditablePairLockActive && hasCommodityCodeValue;
  const isAnyEditablePairFieldLocked = isDescriptionLocked || isCommodityCodeLocked;
  const commodityCodeOptions = useMemo(
    () => getCommodityCodeOptions(commodityCodes, isHydrated),
    [commodityCodes, isHydrated]
  );
  const commodityCodeErrorMessage = errors?.commodityCode?.message
    ? t(errors?.commodityCode?.message, { ns: "errorsText" })
    : "";
  const commodityCodeAriaDescribedBy = errors?.commodityCode?.message ? "commodityCode-error" : "commodityCode-hint";

  const handleChangeDescription = () => {
    const shouldFocusCommodityCode = !isDescriptionLocked && isCommodityCodeLocked;

    // Flush so readOnly is cleared before focusing; otherwise mobile browsers do not open the keyboard.
    flushSync(() => setIsEditablePairUnlocked(true));

    if (shouldFocusCommodityCode) {
      const commodityCodeInput = editablePairWrapperRef.current?.querySelector<HTMLInputElement>("#commodityCode");
      commodityCodeInput?.focus();
      return;
    }

    descriptionInputRef.current?.focus();
  };

  const handleEditablePairBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!isEditablePairUnlocked) {
      return;
    }

    if (isFocusWithinEditablePair(event.relatedTarget, editablePairWrapperRef.current)) {
      return;
    }

    window.setTimeout(() => {
      if (isFocusWithinEditablePair(document.activeElement, editablePairWrapperRef.current)) {
        return;
      }

      const descriptionInput = descriptionInputRef.current;
      if (descriptionInput) {
        setCurrentProductDescription(descriptionInput.value);
      }

      const commodityCodeInput = editablePairWrapperRef.current?.querySelector<HTMLInputElement>("#commodityCode");
      if (commodityCodeInput) {
        setSelectedCommodityCode(commodityCodeInput.value);
      }

      setIsEditablePairUnlocked(false);
    }, 0);
  };

  const handleCommodityCodeSelected = useCallback((value: string) => {
    setSelectedCommodityCode(value);
  }, []);

  useEffect(() => {
    if (!hasValidationErrors && lang === null) {
      setCurrentProductDescription(description ?? "");
      setSelectedCommodityCode(getCommodityCodeLabel(commodityCodes, commodityCode));
    }
  }, [description, commodityCode, commodityCodes, hasValidationErrors, lang]);

  useEffect(() => {
    if (!isEmpty(errors)) {
      scrollToId("errorIsland");
    }
  }, [errors]);

  const errorKeysInOrder = ["consignmentDescription", "commodityCode"];
  const errorMessagesForDisplay = displayErrorMessagesInOrder(errors, errorKeysInOrder);

  return (
    <Main backUrl={route("/create-processing-statement/:documentNumber/add-exporter-details", { documentNumber })}>
      {!isEmpty(errorMessagesForDisplay) && (
        <ErrorSummary
          errors={Object.keys(errorMessagesForDisplay).map((key: any) => {
            if (key === "consignmentDescription") {
              return {
                key,
                message: errorMessagesForDisplay[key].message,
                value: {
                  characterLimit: productDescriptionMaxLength,
                },
              };
            }

            return errorMessagesForDisplay[key];
          })}
        />
      )}
      <div id="consignmentDescriptionEmpty" className="govuk-grid-row">
        <div className="govuk-grid-column-full">
          <Title title={t("addConsignmentDetailsConsignmentPageHeader")} />
          <div className="govuk-warning-text" data-testid="warning-message" role="note">
            {" "}
            <span className="govuk-warning-text__icon" aria-hidden="true">
              {" "}
              !{" "}
            </span>{" "}
            <strong className="govuk-warning-text__text">
              <span className="govuk-warning-text__assistive govuk-visually-hidden">
                {t("commonWarning", { ns: "common" })}
              </span>
              {t(`${isEditing ? "addConsignmentDetailsEditInfo" : "addConsignmentDetailsWarningLabel"}`)}
            </strong>
          </div>
          <SecureForm
            method="post"
            action={
              productId === undefined || productId === null
                ? `/create-processing-statement/${documentNumber}/add-consignment-details?index`
                : `/create-processing-statement/${documentNumber}/add-consignment-details/${productId}`
            }
            csrf={csrf}
          >
            <div className="govuk-grid-row">
              <div className="govuk-grid-column-two-thirds">
                <div ref={editablePairWrapperRef} onBlur={handleEditablePairBlur}>
                  <FormInput
                    containerClassName={
                      isEmpty(errors?.consignmentDescription)
                        ? "govuk-form-group govuk-label--s"
                        : "govuk-form-group govuk-form-group--error govuk-label--s"
                    }
                    label={t("addConsignmentDetailsConsignmentDescriptionHeader")}
                    name="consignmentDescription"
                    type="text"
                    inputProps={{
                      id: "consignmentDescription",
                      "aria-describedby": isEmpty(errors?.consignmentDescription)
                        ? "hint-consignmentDescription"
                        : "error-consignmentDescription",
                      readOnly: isDescriptionLocked,
                      ref: descriptionInputRef,
                    }}
                    value={currentProductDescription ?? description}
                    data-testid="consignmentDescription"
                    inputClassName={classNames("govuk-input", {
                      "govuk-input--error": !isEmpty(errors?.consignmentDescription),
                      "app-input--locked": isDescriptionLocked,
                    })}
                    inputDivProps={{ className: "app-input-with-action" }}
                    suffix={{
                      properties: {},
                      content: isAnyEditablePairFieldLocked ? (
                        <button
                          id="change-description"
                          type="button"
                          className="govuk-button govuk-button--secondary"
                          data-module="govuk-button"
                          data-testid="change-description-button"
                          onClick={handleChangeDescription}
                        >
                          {t("commonChangeLink", { ns: "common" })}
                          <span className="govuk-visually-hidden">
                            {" "}
                            {isDescriptionLocked
                              ? t("addConsignmentDetailsConsignmentDescriptionHeader").toLowerCase()
                              : t("commonCommodityCodeLabel", { ns: "common" }).toLowerCase()}
                          </span>
                        </button>
                      ) : undefined,
                    }}
                    hint={{
                      id: "hint-consignmentDescription",
                      position: "above",
                      text: t("addConsignmentDetailsConsignmentPageHint", { journeyText: t("processingStatement") }),
                      className: "govuk-hint",
                    }}
                    errorProps={{
                      id: "error-consignmentDescription",
                      className: isEmpty(errors?.consignmentDescription) ? "" : "govuk-error-message",
                    }}
                    staticErrorMessage={t(errors?.consignmentDescription?.message, { ns: "errorsText" })}
                    errorPosition={ErrorPosition.AFTER_HINT}
                    containerClassNameError={isEmpty(errors?.consignmentDescription) ? "" : "govuk-form-group--error"}
                    onChange={(e) => setCurrentProductDescription(e.currentTarget.value)}
                    hiddenErrorText={t("commonErrorText", { ns: "errorsText" })}
                    hiddenErrorTextProps={{ className: "govuk-visually-hidden" }}
                  />
                  <div
                    className={classNames("govuk-form-group govuk-!-width-full", {
                      "govuk-form-group--error": errors?.commodityCode?.message,
                    })}
                  >
                    <label className="govuk-label govuk-label--s" htmlFor="commodityCode">
                      {t("commonCommodityCodeLabel", { ns: "common" })}
                    </label>
                    <div id="commodityCode-hint" className="govuk-hint">
                      {t("addConsignmentDetailsConsignmentDescriptionHint")}
                    </div>
                    {isCommodityCodeLocked ? (
                      <div
                        className={classNames("govuk-form-group govuk-!-width-full", {
                          "govuk-form-group--error": errors?.commodityCode?.message,
                        })}
                      >
                        {errors?.commodityCode?.message && (
                          <p id="commodityCode-error" className="govuk-error-message">
                            <span className="govuk-visually-hidden">{t("commonErrorText", { ns: "errorsText" })}</span>
                            {commodityCodeErrorMessage}
                          </p>
                        )}
                        <input
                          id="commodityCode"
                          name="commodityCode"
                          type="text"
                          className={classNames("govuk-input app-input--locked", {
                            "govuk-input--error": errors?.commodityCode?.message,
                          })}
                          value={selectedCommodityCode ?? ""}
                          aria-describedby={commodityCodeAriaDescribedBy}
                          readOnly
                        />
                      </div>
                    ) : (
                      <AutocompleteFormField
                        id="commodityCode"
                        name="commodityCode"
                        errorMessageText={commodityCodeErrorMessage}
                        defaultValue={selectedCommodityCode ?? ""}
                        options={commodityCodeOptions}
                        optionsId="commodity-option"
                        labelClassName="govuk-label"
                        containerClassName={classNames("govuk-form-group govuk-!-width-full", {
                          "govuk-form-group--error": errors?.commodityCode?.message,
                        })}
                        selectProps={{
                          selectClassName: classNames("govuk-select govuk-!-width-full", {
                            "govuk-select--error": errors?.commodityCode?.message,
                          }),
                        }}
                        labelText={""}
                        inputProps={{
                          className: classNames("govuk-input", {
                            "govuk-input--error": errors?.commodityCode?.message,
                          }),
                          "aria-describedby": commodityCodeAriaDescribedBy,
                        }}
                        onSelected={handleCommodityCodeSelected}
                      />
                    )}
                  </div>
                </div>
                <Details
                  summary={t("addConsignmentDetailsConsignmentHelpTitle")}
                  detailsClassName="govuk-details"
                  summaryClassName="govuk-details__summary"
                  detailsTextClassName="govuk-details__text"
                >
                  <p>
                    {t("addConsignmentDetailsConsignmentHelpText1")}{" "}
                    <a className="govuk-link" target="_blank" href="https://www.gov.uk/trade-tariff">
                      {t("addConsignmentDetailsConsignmentHelpText")}
                    </a>
                  </p>
                </Details>
              </div>
            </div>
            {isEditing && (
              <Button
                id="remove-product"
                label={t("addConsignmentDetailsRemoveProduct")}
                className="govuk-button govuk-button--secondary"
                type={BUTTON_TYPE.SUBMIT}
                data-module="govuk-button"
                name="_action"
                value="remove"
                data-testid="remove-product-button"
              />
            )}
            <ButtonGroup />
            <input type="hidden" name="nextUri" value={nextUri ?? ""} />
            <input type="hidden" name="productId" value={productId} />
          </SecureForm>
          <BackToProgressLink
            progressUri="/create-processing-statement/:documentNumber/progress"
            documentNumber={documentNumber}
          />
        </div>
      </div>
    </Main>
  );
};
export default AddConsignmentDetailsIndex;
