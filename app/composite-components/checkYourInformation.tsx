import type { Exporter, IError, ITransport, IValidationError, Journey, StorageDocumentCatch } from "~/types";
import { changeLinkUri } from "~/helpers";
import { route } from "routes-gen";
import { useTranslation } from "react-i18next";
import lowerCase from "lodash/lowerCase";
import isEmpty from "lodash/isEmpty";
import { Main, NotificationBanner, ErrorSummary, Title, SecureForm, formatAddress, ErrorMessage } from "~/components";
import type * as React from "react";
import moment from "moment";
import capitalize from "lodash/capitalize";

type UserReferenceRowProps = {
  userReferenceLabel: string;
  userReference?: string;
  userReferenceChangeRoute?: string;
  notProvidedText?: string;
  changeLinkText: string;
};

const UserReferenceRow = ({
  userReferenceLabel,
  userReference,
  userReferenceChangeRoute,
  notProvidedText,
  changeLinkText,
}: UserReferenceRowProps) => (
  <div className="govuk-summary-list__row">
    <dt className="govuk-summary-list__key govuk-!-width-one-half">{userReferenceLabel}</dt>
    <dd className="govuk-summary-list__value">
      {userReference && !isEmpty(userReference) ? userReference : notProvidedText}
    </dd>
    {userReferenceChangeRoute && (
      <dd className="govuk-summary-list__actions">
        <a id="yourReferenceChangeLink" className="govuk-link" href={userReferenceChangeRoute}>
          {changeLinkText}
          <span className="govuk-visually-hidden"> {lowerCase(userReferenceLabel)}</span>
        </a>
      </dd>
    )}
  </div>
);

type CheckYourInformationDocumentNumberProps = {
  checkInformationHeader?: string;
  documentNumberTitle: string;
  documentNumber: string;
  renderWrapper?: boolean;
  userReference?: string;
  userReferenceLabel?: string;
  userReferenceChangeRoute?: string;
  notProvidedText?: string;
  changeLinkText?: string;
};

export const CheckYourInformationDocumentNumber = ({
  checkInformationHeader,
  documentNumberTitle,
  documentNumber,
  renderWrapper = true,
  userReference,
  userReferenceLabel,
  userReferenceChangeRoute,
  notProvidedText,
  changeLinkText,
}: CheckYourInformationDocumentNumberProps) => {
  const content = (
    <>
      <div className="govuk-summary-list__row">
        <dt className="govuk-summary-list__key govuk-!-width-one-half">{documentNumberTitle}</dt>
        <dd className="govuk-summary-list__value">{documentNumber}</dd>
      </div>
      {userReferenceLabel && changeLinkText && (
        <UserReferenceRow
          userReferenceLabel={userReferenceLabel}
          userReference={userReference}
          userReferenceChangeRoute={userReferenceChangeRoute}
          notProvidedText={notProvidedText}
          changeLinkText={changeLinkText}
        />
      )}
    </>
  );

  if (renderWrapper) {
    return (
      <>
        {checkInformationHeader && <h2 className="govuk-heading-l">{checkInformationHeader}</h2>}
        <dl className="govuk-summary-list govuk-!-margin-bottom-5">{content}</dl>
      </>
    );
  }

  return content;
};

type CheckInfoExporterDetailsProps = {
  checkExporterDetailsHeader: string;
  exporterDetails: Exporter;
  companyNameTitle: string;
  changeLinkText: string;
  changeLinkHiddenText: string;
  companyAddress: string;
  exporterDetailsRoute: any;
  checkInfoRoute: any;
  summaryPageChangeText?: string;
  documentNumber: string;
  userReference?: string;
  userReferenceLabel?: string;
  userReferenceChangeRoute?: string;
  notProvidedText?: string;
};

export const CheckInfoExporterDetails = ({
  checkExporterDetailsHeader,
  exporterDetails,
  companyNameTitle,
  changeLinkText,
  changeLinkHiddenText,
  companyAddress,
  exporterDetailsRoute,
  checkInfoRoute,
  summaryPageChangeText,
  documentNumber,
  userReference,
  userReferenceLabel,
  userReferenceChangeRoute,
  notProvidedText,
}: CheckInfoExporterDetailsProps) => (
  <>
    <h2 className="govuk-heading-l">{checkExporterDetailsHeader}</h2>
    <dl className="govuk-summary-list govuk-!-margin-bottom-5">
      {userReferenceLabel && (
        <UserReferenceRow
          userReferenceLabel={userReferenceLabel}
          userReference={userReference}
          userReferenceChangeRoute={userReferenceChangeRoute}
          notProvidedText={notProvidedText}
          changeLinkText={changeLinkText}
        />
      )}
      <div className="govuk-summary-list__row">
        <dt className="govuk-summary-list__key govuk-!-width-one-half">{companyNameTitle}</dt>
        <dd className="govuk-summary-list__value">{exporterDetails?.exporterCompanyName}</dd>
        <dd className="govuk-summary-list__actions">
          <a
            id="exporterCompanyNameChangeLink"
            aria-label={changeLinkText + " " + changeLinkHiddenText}
            className="govuk-link"
            href={`${route(exporterDetailsRoute, {
              documentNumber,
            })}?nextUri=${route(checkInfoRoute, {
              documentNumber,
            })}#exporterCompanyName`}
          >
            {changeLinkText}
          </a>
          <span className="govuk-visually-hidden">{changeLinkHiddenText}</span>
        </dd>
      </div>
      <div className="govuk-summary-list__row">
        <dt className="govuk-summary-list__key govuk-!-width-one-half">{companyAddress}</dt>
        <dd className="govuk-summary-list__value">
          {formatAddress(
            exporterDetails?.addressOne,
            exporterDetails?.addressTwo,
            exporterDetails?.townCity,
            exporterDetails?.postcode
          )}
        </dd>
        {summaryPageChangeText && (
          <dd className="govuk-summary-list__actions">
            <a
              id="exporterDetailsChangeLink"
              className="govuk-link"
              href={`${route("/create-processing-statement/:documentNumber/add-exporter-details", {
                documentNumber,
              })}?nextUri=${route("/create-processing-statement/:documentNumber/check-your-information", {
                documentNumber,
              })}`}
            >
              {summaryPageChangeText}
              <span className="govuk-visually-hidden"> {lowerCase(companyAddress)}</span>
            </a>
          </dd>
        )}
      </div>
    </dl>
  </>
);

type StorageDocumentTransportDisplayProps = {
  transport: ITransport;
  transportType: string;
  documentNumber: string;
};

export const StorageDocumentTransportDisplay = ({
  transport,
  transportType,
  documentNumber,
}: StorageDocumentTransportDisplayProps) => {
  const { t } = useTranslation(["common", "sdCheckYourInformation", "transportation"]);

  const commonFields = [
    {
      label: t("sdCheckYourInformationConsignmentDestination", { ns: "sdCheckYourInformation" }),
      value: transport.exportedTo?.officialCountryName,
      hasChangeLink: true,
      backLinkId: "exportedTo",
    },
    {
      label: t("sdCheckYourInformationPointOfDestination", { ns: "sdCheckYourInformation" }),
      value: transport.pointOfDestination,
      hasChangeLink: true,
      backLinkId: "pointOfDestination",
    },
    {
      label: t("sdCheckYourInformationDepartureDate", { ns: "sdCheckYourInformation" }),
      value: transport.exportDate,
      hasChangeLink: true,
      backLinkId: "exportDate",
    },
    {
      label: t(`sdCheckYourInformationVehicleDepartureFrom${capitalize(transport.vehicle)}`, {
        ns: "sdCheckYourInformation",
      }),
      value: transport.departurePlace,
      hasChangeLink: true,
      backLinkId: "departurePlace",
    },
    {
      label: t(`sdCheckYourInformationVehicleDepartureNewFrom${capitalize(transport.vehicle)}`, {
        ns: "sdCheckYourInformation",
      }),
      value: transport.departurePort,
      hasChangeLink: true,
      backLinkId: "departurePort",
    },
    {
      label: t("sdCheckYourInformationContainer", { ns: "sdCheckYourInformation" }),
      value: transport.containerNumber,
      hasChangeLink: true,
    },

    {
      label: t("sdCheckYourInformationDepartureDate", { ns: "sdCheckYourInformation" }),
      value: transport.departureDate,
      hasChangeLink: true,
      backLinkId: "departureDate",
    },
  ];

  const sharedFreightBillNumberDepartureCountry = [
    {
      label: t("sdCheckYourInformationContainer", { ns: "sdCheckYourInformation" }),
      value: transport.containerNumbers?.join(", "),
      hasChangeLink: true,
      backLinkId: "containerNumbers.0",
    },
    {
      label: t("sdCheckYourInformationFreightNumber", { ns: "sdCheckYourInformation" }),
      value:
        typeof transport.freightBillNumber === "string" && transport.freightBillNumber.trim() !== ""
          ? transport.freightBillNumber
          : t("sdNotProvided", { ns: "sdCheckYourInformation" }),
      hasChangeLink: true,
      backLinkId: "freightBillNumber",
    },
    {
      label: t("sdCheckYourInformationDepartureCountry", { ns: "sdCheckYourInformation" }),
      value: transport.departureCountry,
      hasChangeLink: true,
      backLinkId: "departureCountry",
    },
  ];

  const transportLabels: any = {
    truckArrival: [
      {
        label: t("sdAddTransportationDetailsTruckNationality", { ns: "sdCheckYourInformation" }),
        value: transport.nationalityOfVehicle,
        hasChangeLink: true,
        backLinkId: "nationalityOfVehicle",
      },
      {
        label: t("sdAddTransportationDetailsRegistrationNumber", { ns: "sdCheckYourInformation" }),
        value: transport.registrationNumber,
        hasChangeLink: true,
        backLinkId: "registrationNumber",
      },
      ...sharedFreightBillNumberDepartureCountry,
      ...commonFields,
    ],
    planeArrival: [
      {
        label: t("sdCheckYourInformationAirWaybillNumber", { ns: "sdCheckYourInformation" }),
        value:
          typeof transport.airwayBillNumber === "string" && transport.airwayBillNumber.trim() !== ""
            ? transport.airwayBillNumber
            : t("sdNotProvided", { ns: "sdCheckYourInformation" }),
        hasChangeLink: true,
        backLinkId: "airwayBillNumber",
      },
      {
        label: t("sdTransportPlaneFlightNumber", { ns: "sdCheckYourInformation" }),
        value: transport.flightNumber,
        hasChangeLink: true,
        backLinkId: "flightNumber",
      },
      ...sharedFreightBillNumberDepartureCountry,
      ...commonFields,
    ],
    trainArrival: [
      {
        label: t("sdTransportRailNumber", { ns: "sdCheckYourInformation" }),
        value: transport.railwayBillNumber,
        hasChangeLink: true,
        backLinkId: "railwayBillNumber",
      },
      ...sharedFreightBillNumberDepartureCountry,
      ...commonFields,
    ],
    containerVesselArrival: [
      {
        label: t("sdCheckYourInformationVesselName", { ns: "sdCheckYourInformation" }),
        value: transport.vesselName,
        hasChangeLink: true,
        backLinkId: "vesselName",
      },
      {
        label: t("sdCheckYourInformationFlagState", { ns: "sdCheckYourInformation" }),
        value: transport.flagState,
        hasChangeLink: true,
        backLinkId: "flagState",
      },
      ...sharedFreightBillNumberDepartureCountry,
      ...commonFields,
    ],
    truck: [
      ...commonFields,
      {
        label: t("sdAddTransportationDetailsTruckNationality", { ns: "sdCheckYourInformation" }),
        value: transport.nationalityOfVehicle,
        hasChangeLink: true,
        backLinkId: "nationalityOfVehicle",
      },
      {
        label: t("sdAddTransportationDetailsRegistrationNumber", { ns: "sdCheckYourInformation" }),
        value: transport.registrationNumber,
        hasChangeLink: true,
        backLinkId: "registrationNumber",
      },
      ...sharedFreightBillNumberDepartureCountry,
    ],
    plane: [
      ...commonFields,
      {
        label: t("sdCheckYourInformationAirWaybillNumber", { ns: "sdCheckYourInformation" }),
        value:
          typeof transport.airwayBillNumber === "string" && transport.airwayBillNumber.trim() !== ""
            ? transport.airwayBillNumber
            : t("sdNotProvided", { ns: "sdCheckYourInformation" }),
        hasChangeLink: true,
        backLinkId: "airwayBillNumber",
      },
      {
        label: t("sdTransportPlaneFlightNumber", { ns: "sdCheckYourInformation" }),
        value: transport.flightNumber,
        hasChangeLink: true,
        backLinkId: "flightNumber",
      },
      ...sharedFreightBillNumberDepartureCountry,
    ],
    train: [
      ...commonFields,
      {
        label: t("sdTransportRailNumber", { ns: "sdCheckYourInformation" }),
        value: transport.railwayBillNumber,
        hasChangeLink: true,
        backLinkId: "railwayBillNumber",
      },
      ...sharedFreightBillNumberDepartureCountry,
    ],
    containerVessel: [
      ...commonFields,
      {
        label: t("sdCheckYourInformationVesselName", { ns: "sdCheckYourInformation" }),
        value: transport.vesselName,
        hasChangeLink: true,
        backLinkId: "vesselName",
      },
      {
        label: t("sdCheckYourInformationFlagState", { ns: "sdCheckYourInformation" }),
        value: transport.flagState,
        hasChangeLink: true,
        backLinkId: "flagState",
      },
      ...sharedFreightBillNumberDepartureCountry,
    ],
  };

  return (
    <>
      {transportLabels[transportType].map((itemData: any) => {
        if (itemData.value) {
          return (
            <div key={itemData.label} className="govuk-summary-list__row">
              <dt className="govuk-summary-list__key">{itemData.label}</dt>
              <dd className="govuk-summary-list__value">{itemData.value}</dd>
              {itemData.hasChangeLink && (
                <dd className="govuk-summary-list__actions">
                  <a
                    aria-label={
                      t("sdSummaryPageChangeLinkText", { ns: "sdCheckYourInformation" }) +
                      " " +
                      lowerCase(itemData.label)
                    }
                    className="govuk-link"
                    href={`/create-non-manipulation-document/${documentNumber}/${changeLinkUri(transportType)}?nextUri=${route(
                      "/create-non-manipulation-document/:documentNumber/check-your-information",
                      {
                        documentNumber,
                      }
                    )}#${itemData.backLinkId}`}
                  >
                    {t("sdSummaryPageChangeLinkText", { ns: "sdCheckYourInformation" })}
                    <span className="govuk-visually-hidden">{" " + lowerCase(itemData.label)}</span>
                  </a>
                </dd>
              )}
            </div>
          );
        }

        return null;
      })}
    </>
  );
};

type CheckYourInformationLayoutProps = {
  hasNotifications: boolean;
  documentNumber: string;
  notificationMessages: string[];
  hasErrors: boolean;
  errors: (IError | IValidationError)[];
  children: JSX.Element;
  backUrl: any;
  summaryHeading: string;
  headingTranslation: string;
  checkInformationHeader: string;
  csrf: string;
  journey: Journey;
  userReference?: string;
  userReferenceLabel?: string;
  userReferenceChangeRoute?: string;
  notProvidedText?: string;
};

export const CheckYourInformationLayout = ({
  hasNotifications,
  documentNumber,
  notificationMessages,
  hasErrors,
  errors,
  children,
  backUrl,
  summaryHeading,
  headingTranslation,
  checkInformationHeader,
  csrf,
  journey,
  userReference,
  userReferenceLabel,
  userReferenceChangeRoute,
  notProvidedText,
}: CheckYourInformationLayoutProps) => {
  const { t } = useTranslation(["common", "pscheckYourInformation", "sdCheckYourInformation"]);
  return (
    <Main backUrl={route(backUrl, { documentNumber })}>
      {hasNotifications && (
        <NotificationBanner header={t("commonImportant", { ns: "common" })} messages={notificationMessages} />
      )}
      {hasErrors && <ErrorSummary errors={errors} />}
      <SecureForm method="post" csrf={csrf}>
        <div className="govuk-grid-row">
          <div className="govuk-grid-column-full">
            <Title
              title={t(summaryHeading, {
                ns: headingTranslation,
              })}
            />
            {journey === "storageNotes" && (
              <CheckYourInformationDocumentNumber
                checkInformationHeader={t(checkInformationHeader, { ns: headingTranslation })}
                documentNumberTitle={t("commonDocumentNumber", { ns: "common" })}
                documentNumber={documentNumber}
                userReference={userReference}
                userReferenceLabel={userReferenceLabel}
                userReferenceChangeRoute={userReferenceChangeRoute}
                notProvidedText={notProvidedText}
                changeLinkText={t("sdSummaryPageChangeLinkText", { ns: "sdCheckYourInformation" })}
              />
            )}
            {children}
          </div>
        </div>
      </SecureForm>
    </Main>
  );
};

export const InsetText: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="govuk-inset-text">{children}</div>
);

type CheckYourInformationRowProps = {
  label: string;
  value: string;
  isActionEnabled?: boolean;
  actionURL?: string;
  t: any;
};

export const CheckYourInformationRow = ({
  label,
  value,
  isActionEnabled = false,
  actionURL,
  t,
}: CheckYourInformationRowProps) => (
  <div className="govuk-summary-list__row">
    <dt className="govuk-summary-list__key govuk-!-width-one-half">{label}</dt>
    <dd className="govuk-summary-list__value">{value}</dd>
    {isActionEnabled && (
      <dd className="govuk-summary-list__actions">
        <a
          aria-label={t("sdSummaryPageChangeLinkText", { ns: "sdCheckYourInformation" }) + " " + lowerCase(label)}
          className="govuk-link"
          href={actionURL}
        >
          {t("sdSummaryPageChangeLinkText", { ns: "sdCheckYourInformation" })}
          <span className="govuk-visually-hidden"> {lowerCase(label)}</span>
        </a>
      </dd>
    )}
  </div>
);

const entryDocumentTypeKeyMap: Record<string, string> = {
  catchCertificate: "sdEntryDocumentTypeCatchCertificate",
  processingStatement: "sdEntryDocumentTypeProcessingStatement",
  storageNotes: "sdEntryDocumentTypeNonManipulationDocument",
};

export const CheckYourInformationProductLayout = ({
  catchItem: ctch,
  index,
  catchValidationError,
  documentNumber,
}: {
  catchItem: StorageDocumentCatch;
  index: number;
  catchValidationError: IValidationError | undefined;
  documentNumber: string;
}) => {
  const { t } = useTranslation(["common", "pscheckYourInformation", "sdCheckYourInformation"]);

  return (
    <div
      key={`catchesdata-${ctch._id}`}
      id={`catches-${index}-certificateNumber`}
      className={catchValidationError === undefined ? "govuk-form-group" : "govuk-form-group govuk-form-group--error"}
    >
      {catchValidationError?.message !== undefined && (
        <ErrorMessage
          text={t(catchValidationError?.message, { ns: "errorsText" })}
          visuallyHiddenText={t("commonErrorText", { ns: "errorsText" })}
        />
      )}
      <InsetText>
        {t(
          ctch.certificateType === "uk"
            ? "sdCheckYourInformationProductsInsetTextUKIssued"
            : "sdCheckYourInformationProductsInsetTextThirdCountryIssued",
          { ns: "sdCheckYourInformation" }
        )}
      </InsetText>
      <dl className="govuk-summary-list govuk-!-margin-bottom-5">
        <CheckYourInformationRow
          label={t("sdSummaryPageWasCCissued", { ns: "sdCheckYourInformation" })}
          value={ctch.certificateType === "uk" ? t("commonYesLabel") : t("commonNoLabel")}
          isActionEnabled={true}
          actionURL={`/create-non-manipulation-document/${documentNumber}/add-product-to-this-consignment/${index}?nextUri=${route(
            "/create-non-manipulation-document/:documentNumber/check-your-information",
            { documentNumber: documentNumber }
          )}`}
          t={t}
        />
        {ctch.certificateType === "non_uk" && ctch.entryDocumentType && (
          <CheckYourInformationRow
            label={t("sdCheckYourInformationEntryDocumentType", { ns: "sdCheckYourInformation" })}
            value={t(entryDocumentTypeKeyMap[ctch.entryDocumentType] ?? "", { ns: "sdCheckYourInformation" })}
            isActionEnabled={true}
            actionURL={`/create-non-manipulation-document/${documentNumber}/add-product-to-this-consignment/${index}#${documentNumber}-catches-${index}-entryDocumentType?nextUri=${route(
              "/create-non-manipulation-document/:documentNumber/check-your-information",
              { documentNumber }
            )}`}
            t={t}
          />
        )}
        <CheckYourInformationRow
          label={t("sdCheckYourInformationUkentryDocumentNumber", { ns: "sdCheckYourInformation" })}
          value={ctch.certificateNumber}
          isActionEnabled={true}
          actionURL={`/create-non-manipulation-document/${documentNumber}/add-product-to-this-consignment/${index}?nextUri=${route(
            "/create-non-manipulation-document/:documentNumber/check-your-information",
            { documentNumber }
          )}`}
          t={t}
        />
        {ctch.certificateType === "non_uk" && ctch.issuingCountry && (
          <CheckYourInformationRow
            label={t("sdCheckYourInformationIssuingCountry", { ns: "sdCheckYourInformation" })}
            value={ctch.issuingCountry.officialCountryName}
            isActionEnabled={true}
            actionURL={`/create-non-manipulation-document/${documentNumber}/add-product-to-this-consignment/${index}#catches-${index}-issuingCountry?nextUri=${route(
              "/create-non-manipulation-document/:documentNumber/check-your-information",
              { documentNumber }
            )}`}
            t={t}
          />
        )}
      </dl>
      <InsetText>
        {t("sdConsignmentItemlabel", { ns: "sdCheckYourInformation" }).replace(
          "{{itemNumber}}",
          (index + 1).toString()
        )}
      </InsetText>
      <dl className="govuk-summary-list govuk-!-margin-bottom-5">
        <CheckYourInformationRow
          label={t("sdSpeciesLabel", { ns: "sdCheckYourInformation" })}
          value={ctch.product}
          isActionEnabled={true}
          actionURL={`/create-non-manipulation-document/${documentNumber}/add-product-to-this-consignment/${index}?nextUri=${route(
            "/create-non-manipulation-document/:documentNumber/check-your-information",
            { documentNumber }
          )}`}
          t={t}
        />
        <CheckYourInformationRow
          label={t("sdCommodityCodeLabel", { ns: "sdCheckYourInformation" })}
          value={ctch.commodityCode}
          t={t}
        />
        {ctch.productDescription && (
          <CheckYourInformationRow
            label={t("sdProductDescription", { ns: "sdCheckYourInformation" })}
            value={ctch.productDescription}
            t={t}
          />
        )}
        {(() => {
          const docs = Array.isArray(ctch.supportingDocuments)
            ? ctch.supportingDocuments.filter((d) => d && d.trim() !== "")
            : [];
          return (
            <CheckYourInformationRow
              label={t("sdSupportingDocuments", { ns: "sdCheckYourInformation" })}
              value={docs.length > 0 ? docs.join(", ") : t("sdNotProvided", { ns: "sdCheckYourInformation" })}
              t={t}
            />
          );
        })()}
        {ctch.netWeightProductArrival && (
          <CheckYourInformationRow
            label={t("sdNetWeightArrival", { ns: "sdCheckYourInformation" })}
            value={`${Number(ctch.netWeightProductArrival).toFixed(2)}kg`}
            t={t}
          />
        )}
        {ctch.netWeightFisheryProductArrival && (
          <CheckYourInformationRow
            label={t("sdNetFisheryWeightArrival", { ns: "sdCheckYourInformation" })}
            value={`${Number(ctch.netWeightFisheryProductArrival).toFixed(2)}kg`}
            t={t}
          />
        )}
        {ctch.netWeightProductDeparture && (
          <CheckYourInformationRow
            label={t("sdNetWeightDeparture", { ns: "sdCheckYourInformation" })}
            value={`${Number(ctch.netWeightProductDeparture).toFixed(2)}kg`}
            isActionEnabled={true}
            actionURL={`/create-non-manipulation-document/${documentNumber}/departure-product-summary?nextUri=${route(
              "/create-non-manipulation-document/:documentNumber/check-your-information",
              { documentNumber }
            )}`}
            t={t}
          />
        )}
        {ctch.netWeightFisheryProductDeparture && (
          <CheckYourInformationRow
            label={t("sdNetFisheryWeightDeparture", { ns: "sdCheckYourInformation" })}
            value={`${Number(ctch.netWeightFisheryProductDeparture).toFixed(2)}kg`}
            isActionEnabled={true}
            actionURL={`/create-non-manipulation-document/${documentNumber}/departure-product-summary?nextUri=${route(
              "/create-non-manipulation-document/:documentNumber/check-your-information",
              { documentNumber }
            )}`}
            t={t}
          />
        )}
        {!ctch.netWeightProductDeparture && !ctch.netWeightFisheryProductDeparture && ctch.productWeight && (
          <CheckYourInformationRow
            label={t("sdCheckYourInformationExportWeightLabel", { ns: "sdCheckYourInformation" })}
            value={`${Number(ctch.productWeight).toFixed(2)}kg`}
            t={t}
          />
        )}
        {ctch.dateOfUnloading && (
          <CheckYourInformationRow
            label={t("sdCheckYourInformationUkentryDate", { ns: "sdCheckYourInformation" })}
            value={moment(ctch.dateOfUnloading, "DD/MM/YYYY").format("D MMMM YYYY")}
            t={t}
          />
        )}
        {ctch.placeOfUnloading && (
          <CheckYourInformationRow
            label={t("sdCheckYourInformationUkentryPlace", { ns: "sdCheckYourInformation" })}
            value={ctch.placeOfUnloading}
            t={t}
          />
        )}
        {ctch.transportUnloadedFrom && (
          <CheckYourInformationRow
            label={t("sdCheckYourInformationUkentryTransportDetails", { ns: "sdCheckYourInformation" })}
            value={ctch.transportUnloadedFrom}
            t={t}
          />
        )}
        <CheckYourInformationRow
          label={t("sdCheckYourInformationUkentryWeightOnDocument", { ns: "sdCheckYourInformation" })}
          value={`${Number(ctch.weightOnCC).toFixed(2)}kg`}
          t={t}
        />
      </dl>
    </div>
  );
};
