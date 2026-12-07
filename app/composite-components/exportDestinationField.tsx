import classNames from "classnames";
import { FormSelect } from "@capgeminiuk/dcx-react-library";
import { useTranslation } from "react-i18next";
import { AutocompleteFormField } from "~/components";
import type { ICountry } from "~/types";

type ExportDestinationFieldProps = {
  countries: ICountry[];
  errors?: any;
  formData: any;
  exportLocation?: any;
  labelKey: string;
  hintKey: string;
  namespace?: string;
};

export const ExportDestinationField = ({
  countries,
  errors,
  formData,
  exportLocation,
  labelKey,
  hintKey,
  namespace = "common",
}: ExportDestinationFieldProps) => {
  const { t } = useTranslation(["common", "errorsText", namespace]);
  const options = ["", ...countries.map((c: ICountry) => c.officialCountryName)];
  const defaultValue = formData.exportedTo === "" ? "" : exportLocation?.exportedTo?.officialCountryName ?? "";
  const selectClassName = classNames("govuk-select", {
    "govuk-select--error": errors?.exportDestination,
  });
  const inputClassName = classNames("govuk-input", {
    "govuk-input--error": errors?.exportDestination,
  });

  return (
    <AutocompleteFormField
      containerClassName={classNames("govuk-form-group govuk-!-width-two-thirds ", {
        "govuk-form-group--error": errors?.exportDestination,
      })}
      options={options}
      optionsId="country-option"
      errorMessageText={t(errors?.exportDestination?.message, { ns: "errorsText" })}
      errorVisuallyHiddenText={{
        text: t("commonErrorText", { ns: "errorsText" }),
        className: "govuk-visually-hidden",
      }}
      id="exportDestination"
      name="exportedTo"
      defaultValue={defaultValue}
      labelText={t(labelKey, namespace === "common" ? {} : { ns: namespace })}
      hintText={t(hintKey, namespace === "common" ? {} : { ns: namespace })}
      selectProps={{
        id: "exportDestination",
        selectClassName,
      }}
      // Before hydration users with JS get an inert input that looks like the autocomplete, so the native
      // dropdown can't be opened and then vanish on hydration. The select stays in the DOM for no-JS users and
      // as the submitted value if hydration never completes.
      customNonJSComp={
        <>
          <div className="app-hide-when-js">
            <FormSelect
              name="exportedTo"
              id="exportDestination"
              options={options}
              defaultValue={defaultValue}
              selectClassName={selectClassName}
            />
          </div>
          <div className="app-show-block-when-js">
            <input
              className={inputClassName}
              type="text"
              readOnly
              aria-hidden="true"
              tabIndex={-1}
              defaultValue={defaultValue}
              data-testid="exportDestination-placeholder"
            />
          </div>
        </>
      }
      inputProps={{
        className: inputClassName,
        "aria-describedby": "exportDestination-hint",
      }}
    />
  );
};
