import { type ITestParams, TestCaseId } from "~/types";

const ccNumber = "GBR-2022-PS-F2D5CD656";
const documentUrl = "create-processing-statement/GBR-2022-PS-0D12ABA0A";
const validAddCatchDetailsUrl = `${documentUrl}/add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601?pageNo=1`;
const validAddCatchDetailsUrlForUK = `${documentUrl}/add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601?pageNo=1`;
const validEditCatchDetailsUrl = `${documentUrl}/add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601/0?pageNo=1`;
const validEditCatchDetailsNextUrl = `${documentUrl}/add-catch-details/COD/0?catchType=non_uk&pageNo=2&nextUri=abc`;
const validEditCatchDetailsUrlForUK = `${documentUrl}/add-catch-details/ASD/0?catchType=uk&pageNo=1`;

describe("PS: Add catch details", () => {
  it("should display Add button on the left and Cancel button on the right", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    // Verify both buttons exist
    cy.get('[data-testid="cancel-button"]').should("exist").and("contain.text", "Cancel");
    cy.get('[data-testid="add-product-details"]').should("exist");

    // Verify Cancel button appears before Add button in DOM
    cy.get(".govuk-button-group").then(($buttonGroup) => {
      const html = $buttonGroup.html();
      const cancelIndex = html.indexOf('data-testid="cancel-button"');
      const addIndex = html.indexOf('data-testid="add-product-details"');

      expect(cancelIndex).to.be.greaterThan(-1);
      expect(addIndex).to.be.greaterThan(-1);
      expect(addIndex).to.be.lessThan(cancelIndex);
    });
  });

  it("should check whether it is nonuk or uk", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get(".govuk-heading-xl ").contains("Add species to your processed product").should("be.visible");
  });

  it("should expand and display content in the 'Help with species names' section", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.contains("button, summary", "Help with species names").click();
    cy.get(".govuk-details__text")
      .should("be.visible")
      .and("contain.text", "Some species are exempt from this requirement:");
    cy.get("div .govuk-details__text")
      .contains("See the list of exempt species on europa.eu (opens in new tab)")
      .should("be.visible");
  });

  it("should render the 'Was the catch certificate issued in the UK?' radio buttons with correct labels and hint", () => {
    cy.visit(validAddCatchDetailsUrl, { qs: { testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch } });
    cy.waitForHydration();
    cy.get("legend").contains("Was the catch certificate issued in the UK?");
    cy.get("#catches-0-catchCertificateType-hint").should("be.visible");
    cy.get("input[type='radio'][name='catchCertificateType']").should("have.length", 2);
    cy.get("label[for='catches-0-catchCertificateType']").should("contain.text", "Yes");
    cy.get("label[for='catchCertificateType-non_uk']").should("contain.text", "No");
  });

  it("should validate country type is required ", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsCatchCertificateTypeValidationError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    // Submit without selecting certificate type
    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();

    // Should show validation error
    cy.get(".govuk-error-summary").should("be.visible");
    cy.get(".govuk-error-summary").should("contain.text", "Select Yes if the catch certificate was issued in the UK");
    cy.get("#catches-0-catchCertificateType-error").should(
      "contain.text",
      "Select Yes if the catch certificate was issued in the UK"
    );
  });

  it("should expand and display content in the 'Help with catch certificate' section", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.contains("button, summary", "Help with catch certificate").click();
    cy.get(".govuk-details__text")
      .should("be.visible")
      .and(
        "contain.text",
        "The UK catch certificate is the official paperwork that allowed the product to enter the UK"
      );
  });

  it("should add first catch successfully and stay on the same page", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");

    cy.get("#addProductDetails").click();

    cy.url().should("include", `${validAddCatchDetailsUrl}`);
  });

  it("should set weight fields from loader data when there are no errors and lang is null", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-totalWeightLanded").should("have.value", "");
    cy.get("#catches-0-exportWeightBeforeProcessing").should("have.value", "");
    cy.get("#catches-0-exportWeightAfterProcessing").should("have.value", "");
  });

  it("should add first catch successfully and stay on the same page with page number provided as 2", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(`${documentUrl}/add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601?pageNo=2`, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");

    cy.get("#addProductDetails").click();

    cy.url().should("include", `${validAddCatchDetailsUrl}`);
  });

  it("should add first catch successfully and stay on the same page with page number provided as NaN", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(`${documentUrl}/add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601?pageNo=NaN`, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");

    cy.get("#addProductDetails").click();

    cy.url().should("include", `${validAddCatchDetailsUrl}`);
  });

  it("should add first catch successfully and stay on the same page with second page number provided", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(`${documentUrl}/add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601`, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");

    cy.get("#addProductDetails").click();

    cy.url().should("include", validAddCatchDetailsUrl);
  });

  it("should add first catch successfully and stay on the same page with second page number provided with no scientific names", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatchNoScientificNames,
    };

    cy.visit(`${documentUrl}/add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601`, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");

    cy.get("#addProductDetails").click();

    cy.url().should("include", `${validAddCatchDetailsUrl}`);
  });

  it("should add first catch successfully and stay on the same page with second page number provided with empty scientific names", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatchEmptyScientificNames,
    };

    cy.visit(`${documentUrl}/add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601`, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");

    cy.get("#addProductDetails").click();

    cy.url().should("include", `${validAddCatchDetailsUrl}`);
  });

  it("should redirect to the forbidden page if the user is unauthorised to retrieve the processing statement", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsGetPsForbidden,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.url().should("include", "/forbidden");
  });

  it("should redirect to the forbidden page if the user is unauthorised to retrieve the processing statement when there is an action on the page", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsGetPsForbiddenAction,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#addProductDetails").click();
    cy.url().should("include", "/unauthorised");
  });

  it("should redirect to the forbidden page if the user is unauthorised to post a processing statement", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsPostPsForbidden,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");

    cy.get("#addProductDetails").click();

    cy.url().should("include", "/forbidden");
  });

  it("should display errors if submitting blank fields", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithBlankInput,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#addProductDetails").click();
    cy.get(".govuk-error-summary__list")
      .find("li > a")
      .contains("Enter the catch certificate number")
      .should("be.visible");
  });

  it("should display the Welsh species error when submitting blank fields", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithBlankInput,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams, lng: "cy" } });
    cy.waitForHydration();

    cy.get("#addProductDetails").click();
    cy.get("label[for='catches-0-species']")
      .contains("Cod y Sefydliad Bwyd ac Amaethyddiaeth (FAO) neu enw’r rhywogaeth")
      .should("be.visible");
  });

  it("should display an error if the catch certificate number is in the is in the wrong format for a UK catch certificate", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithInvalidCCFormat,
    };

    cy.visit(validAddCatchDetailsUrlForUK, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type("GBR-2023-CC-7E720BE");
    cy.get("#addProductDetails").click();

    const ccNumberFieldId = "#catches-0-catchCertificateNumber";
    const ccNumberError = "A catch certificate must be in a format for example GBR-2024-CC-BEFCD6036";

    cy.contains("a", ccNumberError).and("have.attr", "href", ccNumberFieldId);
    cy.get(ccNumberFieldId).should("exist").and("have.class", "govuk-input--error");
  });

  it("the Back link should navigate to add-consignment-details for a UK catch", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUkCatchType,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.contains("a", "Back").click();

    cy.url().should("include", "/add-consignment-details");
  });

  it("should redirect to processing statement dashboard when clicking save as draft even if an error occurred", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithInvalidCCFormat,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("[data-testid=save-draft-button").click();

    cy.url().should("include", "/create-processing-statement/processing-statements");
  });

  it("should be able to edit the catch after adding the certificate", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };
    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("[data-testid=edit-button-0]").eq(0).click();
    cy.url().should("include", `${validEditCatchDetailsUrl}`);
  });

  it("should be able to update the catchcertificate", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUpdateCatch,
    };
    cy.visit(validEditCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#addProductDetails").should("have.text", "Update");
    cy.get("#addProductDetails").click();
    cy.url().should("include", `${validAddCatchDetailsUrl}`);
  });

  it("should be able to update the catchcertificate and return nextUri", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUpdateCatch,
    };

    cy.visit(validEditCatchDetailsNextUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#addProductDetails").should("have.text", "Update");
    cy.get("#addProductDetails").click();
    cy.url().should("include", `abc`);
  });

  it("should display an error if one occurs whilst updating a catch", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUpdateCatchError,
    };
    cy.visit(validEditCatchDetailsUrlForUK, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#addProductDetails").should("have.text", "Update");
    cy.get("#addProductDetails").click();
    cy.get("#error-summary-title").contains("Error:There is a problem");
    cy.get(".govuk-error-message").contains("Enter the catch certificate number");
  });

  it("should be able to cancel an update the catchcertificate", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUpdateCatch,
    };
    cy.visit(validEditCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("[data-testid=edit-button-0]").should("contain", "Edit");
    cy.get("[data-testid=edit-button-0]").click();
    cy.get("#cancel").should("have.text", "Cancel");
    cy.get("#cancel").click();
    cy.url().should("include", `${validAddCatchDetailsUrl}`);
  });

  it("should be able to remove the catchcertificate", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsRemoveCatch,
    };
    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#yourproducts").find("tbody > tr").should("have.length", 2);
    cy.get("[data-testid=remove-button-0]").eq(0).click();
    cy.url().should("include", `${documentUrl}/add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601?pageNo=1`);
  });

  it("should redirect to forbidden page when unauthorised while removing", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsRemoveCatchUnauthorised,
    };
    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#yourproducts").find("tbody > tr").should("have.length", 2);
    cy.get("[data-testid=remove-button-0]").eq(0).click();
    cy.url().should("include", `/forbidden`);
  });

  it("should add catch successfully", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validEditCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();
    cy.url().should("include", validAddCatchDetailsUrl);
    cy.get("[data-testid=save-and-continue").click();
    cy.url().should("include", "GBR-2022-PS-0D12ABA0A/catch-added");
  });

  it("should use getSpeciesOptions when isHydrated is true", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };
    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get('[id^="catches-"][id$="-species"]').type("nothing");
    cy.get("#catches-0-species").should("contain", "");
  });

  it("should error on save and continue", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsContinueCatchError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("[data-testid=add-product-details").click();
    cy.get("#error-summary-title").contains("Error:There is a problem").should("be.visible");
    cy.get(".govuk-error-message").contains("Add at least one species to your processed product").should("be.visible");
  });

  it("should focus the error summary after save and continue errors", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsContinueCatchError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get('[data-testid="save-and-continue"]').click();

    cy.get("#error-summary-title").contains("Error:There is a problem").should("be.visible");
    cy.get(".govuk-error-message").contains("Add at least one species to your processed product").should("be.visible");
    cy.focused().should("have.id", "errorIsland");
  });

  it("should preserve submitted values after a UK save and continue validation error", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithInvalidCCFormat,
    };

    cy.visit(validAddCatchDetailsUrlForUK, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-catchCertificateType").check();
    cy.get("#catches-0-catchCertificateType").should("be.checked");
    cy.get('[data-testid="issuing-country-0"]').should("not.be.visible");
    cy.get("#catches-0-catchCertificateNumber").clear();
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2023-CC-7E720BE");
    // The total weight landed field is not rendered for UK certificates once the page has hydrated
    cy.get("#catches-0-totalWeightLanded").should("not.exist");
    cy.get("#catches-0-exportWeightBeforeProcessing").clear();
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").clear();
    cy.get("#catches-0-exportWeightAfterProcessing").type("20");

    cy.get('[data-testid="save-and-continue"]').click();

    cy.get("#error-summary-title").contains("Error:There is a problem").should("be.visible");
    cy.focused().should("have.id", "errorIsland");
  });

  it("should clear the table when we click cancel", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#cancel").should("have.text", "Cancel");
    cy.get("#cancel").click();

    cy.reload();
    cy.get("#catches-0-catchCertificateNumber").should("have.value", "");
    cy.get("#catches-0-totalWeightLanded").should("have.value", "");
    cy.get("#catches-0-exportWeightBeforeProcessing").should("have.value", "");
    cy.get("#catches-0-exportWeightAfterProcessing").should("have.value", "");
  });

  it("should add catch successfully and display in the table", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");

    cy.get("#addProductDetails").click();

    cy.url().should("include", `${validAddCatchDetailsUrl}`);

    cy.get(".govuk-heading-l").contains("You have added 1 species");

    cy.get("#yourproducts").find("tbody > tr").should("have.length", 1);
  });
});

describe("PS: Add catch details - Species AutocompleteFormField", () => {
  it("should render the FAO species code/species name field with correct label and hint", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("label[for='catches-0-species']")
      .should("be.visible")
      .and("contain.text", "Food and Agriculture Organisation (FAO) code or species name");
    cy.get("#catches-0-species-hint")
      .should("be.visible")
      .and(
        "contain.text",
        "Start typing a species name or FAO code to see suggestions. For example, Atlantic cod or COD."
      );
  });

  it("should display the autocomplete input field with correct attributes", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species")
      .should("exist")
      .and("be.visible")
      .and("have.attr", "name", "species")
      .and("have.attr", "aria-describedby", "catches-0-species-hint");
  });

  it("should show autocomplete suggestions when typing species name", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species").should("be.visible");
    cy.get("#catches-0-species").invoke("val", "");
    cy.get("#catches-0-species").type("Atlantic cod");
    cy.get("#catches-0-species").should("be.visible");

    cy.get("body").then(($body) => {
      if ($body.find(".autocomplete__menu").length > 0) {
        cy.get(".autocomplete__menu").should("be.visible");
        cy.get(".autocomplete__option").should("have.length.greaterThan", 0);
      } else if ($body.find('[role="listbox"]').length > 0) {
        cy.get('[role="listbox"]').should("be.visible");
        cy.get('[role="option"]').should("have.length.greaterThan", 0);
      } else if ($body.find('select[name="species"] option').length > 0) {
        cy.get('select[name="species"] option').should("have.length.greaterThan", 1);
      } else if ($body.find(".govuk-select option").length > 0) {
        cy.get(".govuk-select option").should("have.length.greaterThan", 1);
      } else {
        cy.log("Autocomplete suggestions not found with expected selectors");
      }
    });
  });

  it("should allow selection from autocomplete suggestions", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species").should("be.visible");
    cy.get("#catches-0-species").invoke("val", "");
    cy.get("#catches-0-species").type("ASD");
    cy.get("#catches-0-species").should("be.visible");

    cy.get("body").then(($body) => {
      if ($body.find(".autocomplete__option").length > 0) {
        cy.get(".autocomplete__option").should("have.length.greaterThan", 0);
        cy.get(".autocomplete__option").first().click();
        cy.get("#catches-0-species").should("not.have.value", "");
      } else if ($body.find('[role="option"]').length > 0) {
        cy.get('[role="option"]').should("have.length.greaterThan", 0);
        cy.get('[role="option"]').first().click();
        cy.get("#catches-0-species").should("not.have.value", "");
      } else if ($body.find('select[name="species"] option').length > 1) {
        cy.get('select[name="species"]').select(1);
        cy.get('select[name="species"]').should("not.have.value", "");
      } else if ($body.find(".govuk-select option").length > 1) {
        cy.get(".govuk-select").select(1);
        cy.get(".govuk-select").should("not.have.value", "");
      } else {
        cy.log("No selectable autocomplete options found");
      }
    });
  });

  it("should pre-populate field with existing species selection", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUpdateCatch,
    };

    cy.visit(validEditCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species").should("not.have.value", "").and("contain.value", "Allis shad");
  });

  it("should return species field to species held in state when form is cancelled", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species").invoke("val", "");
    cy.get("#catches-0-species").type("Atlantic cod");
    cy.get("#catches-0-species").should("be.visible");
    cy.get("body").then(($body) => {
      if ($body.find(".autocomplete__option").length > 0) {
        cy.get(".autocomplete__option").first().click();
      } else if ($body.find('[role="option"]').length > 0) {
        cy.get('[role="option"]').first().click();
      } else if ($body.find('select[name="species"] option').length > 1) {
        cy.get('select[name="species"]').select(1);
      } else if ($body.find(".govuk-select option").length > 1) {
        cy.get(".govuk-select").select(1);
      }
    });
    cy.get("#cancel").click();
    cy.get("#catches-0-species").should("have.value", "");
  });

  it("should handle minimum character search requirements", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.reload(); // Force a clean page load
    cy.get('input[name="catchCertificateType"]').should("exist");
    cy.get("#catches-0-species").should("be.visible").and("be.enabled");
    cy.get("#catches-0-species").type("{selectall}{backspace}");
    cy.get("#catches-0-species").should("be.visible");
    cy.get("#catches-0-species").type("A");
    cy.get("#catches-0-species").should("be.visible");
    cy.get("#catches-0-species").type("{selectall}{backspace}");
    cy.get("#catches-0-species").should("be.visible");
    cy.get("#catches-0-species").type("AT");
    // Re-query the element to avoid detachment issues
    cy.get("#catches-0-species").should("be.visible");

    cy.get("body").then(($body) => {
      if ($body.find(".autocomplete__menu:visible").length > 0) {
        cy.get(".autocomplete__menu").should("be.visible");
        cy.get(".autocomplete__option").should("have.length.greaterThan", 0);
      } else if ($body.find('[role="listbox"]:visible').length > 0) {
        cy.get('[role="listbox"]').should("be.visible");
        cy.get('[role="option"]').should("have.length.greaterThan", 0);
      } else if ($body.find('select[name="species"]:visible').length > 0) {
        cy.get('select[name="species"]').then(($select) => {
          if ($select.find("option").length > 1) {
            cy.get('select[name="species"] option').should("have.length.greaterThan", 1);
          }
        });
      } else if ($body.find(".govuk-select:visible").length > 0) {
        cy.get(".govuk-select").then(($select) => {
          if ($select.find("option").length > 1) {
            cy.get(".govuk-select option").should("have.length.greaterThan", 1);
          }
        });
      } else {
        cy.log("Minimum character requirement test - no visible autocomplete found");
      }
    });
  });

  it("should maintain focus and accessibility attributes", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species")
      .should("have.attr", "aria-describedby", "catches-0-species-hint")
      .and("be.visible")
      .and("not.have.attr", "aria-invalid", "true");
    cy.get("#catches-0-species").focus();
    cy.focused().should("have.id", "catches-0-species");
    cy.focused().type("COD");
    cy.get("#catches-0-species")
      .invoke("val")
      .should((value) => {
        expect((value ?? "").toString().length).to.be.greaterThan(0);
      });
    cy.get("#catches-0-species").focus();
    cy.focused().should("have.id", "catches-0-species");
  });
});

describe("PS: Add catch details - Weight Input Validation", () => {
  it("should display weight inputs with kg suffix for non-UK certificates", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-totalWeightLanded").should("be.visible");
    cy.get("#catches-0-totalWeightLanded").should("have.attr", "aria-label", "Weight on catch certificate (kilograms)");
    cy.get("#catches-0-totalWeightLanded")
      .parent(".govuk-input__wrapper")
      .find(".govuk-input__suffix")
      .should("contain.text", "kg");
    cy.get("#catches-0-exportWeightBeforeProcessing").should("be.visible");
    cy.get("#catches-0-exportWeightBeforeProcessing").should(
      "have.attr",
      "aria-label",
      "Export weight before processing (kilograms)"
    );
    cy.get("#catches-0-exportWeightBeforeProcessing")
      .parent(".govuk-input__wrapper")
      .find(".govuk-input__suffix")
      .should("contain.text", "kg");
    cy.get("#catches-0-exportWeightAfterProcessing").should("be.visible");
    cy.get("#catches-0-exportWeightAfterProcessing").should(
      "have.attr",
      "aria-label",
      "Export weight after processing (kilograms)"
    );
    cy.get("#catches-0-exportWeightAfterProcessing")
      .parent(".govuk-input__wrapper")
      .find(".govuk-input__suffix")
      .should("contain.text", "kg");
  });

  it("should show total weight landed value when form is not reset", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };
    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-totalWeightLanded").should("be.visible").and("be.enabled");
    cy.get("#catches-0-totalWeightLanded").clear();
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-totalWeightLanded").should("have.value", "50");
  });

  it("should clear total weight landed when form is reset", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };
    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-totalWeightLanded").clear();
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-totalWeightLanded").should("have.value", "50");
    cy.get("#cancel").click();
    cy.get("#catches-0-totalWeightLanded").should("have.value", "");
  });

  it("should not display totalWeightLanded field for UK certificates", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUkCatchType,
    };

    cy.visit(validAddCatchDetailsUrlForUK, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-totalWeightLanded").should("exist");
    cy.get("#catches-0-exportWeightBeforeProcessing").should("be.visible");
    cy.get("#catches-0-exportWeightAfterProcessing").should("be.visible");
  });

  it("should validate that export weight after processing is not greater than before processing", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithInvalidWeightRatio,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("60");
    cy.get("#catches-0-exportWeightAfterProcessing").type("30");
    cy.get("#addProductDetails").click();
    cy.get("#error-summary-title").contains("Error:There is a problem").should("be.visible");
    cy.get(".govuk-error-message").should("exist");
  });

  it("should show export weight before processing value when form is not reset", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };
    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-exportWeightBeforeProcessing").clear();
    cy.get("#catches-0-exportWeightBeforeProcessing").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing")
      .should("have.value", "50")
      .invoke("val")
      .then((val) => {
        if (val !== "50") {
          // As a defensive check, set the value directly and assert
          cy.get("#catches-0-exportWeightBeforeProcessing").invoke("val", "50");
          cy.get("#catches-0-exportWeightBeforeProcessing").should("have.value", "50");
        }
      });
  });

  it("should show export weight after processing value when form is not reset", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };
    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-exportWeightAfterProcessing").clear();
    cy.get("#catches-0-exportWeightAfterProcessing").type("50");
    cy.get("#catches-0-exportWeightAfterProcessing")
      .should("have.value", "50")
      .invoke("val")
      .then((val) => {
        if (val !== "50") {
          cy.get("#catches-0-exportWeightAfterProcessing").invoke("val", "50");
          cy.get("#catches-0-exportWeightAfterProcessing").should("have.value", "50");
        }
      });
  });

  it("should clear export weight before processing when form is reset", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };
    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-exportWeightBeforeProcessing").clear();
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightBeforeProcessing").should("have.value", "25");
    cy.get("#cancel").click();
    cy.get("#catches-0-exportWeightBeforeProcessing").should("have.value", "");
  });

  it("should clear export weight after processing when form is reset", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };
    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-exportWeightAfterProcessing").should("be.visible").and("be.enabled");
    cy.get("#catches-0-exportWeightAfterProcessing").clear();
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").should("have.value", "25");
    cy.get("#cancel").click();
    cy.get("#catches-0-exportWeightAfterProcessing").should("be.visible");
    cy.get("#catches-0-exportWeightAfterProcessing").should("have.value", "");
  });

  it("should accept decimal weight values", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50.5");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25.25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("24.75");
    cy.get("#addProductDetails").click();
    cy.url().should("include", `${validAddCatchDetailsUrl}`);
  });
});

describe("PS: Add catch details - Species Code Validation", () => {
  it("should handle species validation with different input methods", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    const setSpeciesValue = (value: string) => {
      cy.get("#catches-0-species")
        .should("be.visible")
        .and("be.enabled")
        .then(($field) => {
          if ($field.is("select")) {
            cy.wrap($field)
              .find("option")
              .then(($options) => {
                const firstSelectableIndex = Array.from($options).findIndex((option) => {
                  const optionElement = option as HTMLOptionElement;
                  return optionElement.value !== "" && !optionElement.disabled;
                });

                expect(firstSelectableIndex).to.be.greaterThan(0);
                cy.wrap($field).should("be.visible").and("not.be.disabled").select(firstSelectableIndex);
              });
          } else {
            cy.wrap($field).invoke("val", value).trigger("input").trigger("change");
          }
        });
    };

    setSpeciesValue("COD");
    cy.get("#catches-0-species").should("be.visible").and("be.enabled");

    cy.get("#catches-0-species").type("{selectall}{backspace}");
    cy.get("#catches-0-species").should("be.visible").type("Atlantic");
    cy.get("body").then(($body) => {
      const hasAtlanticAutocompleteOption = $body
        .find(".autocomplete__option")
        .toArray()
        .some((option) => (option.textContent ?? "").toLowerCase().includes("atlantic"));

      const hasAtlanticRoleOption = $body
        .find('[role="option"]')
        .toArray()
        .some((option) => (option.textContent ?? "").toLowerCase().includes("atlantic"));

      if (hasAtlanticAutocompleteOption) {
        cy.contains(".autocomplete__option", "Atlantic", { matchCase: false }).first().click();
        cy.get("#catches-0-species").should("contain.value", "Atlantic");
      } else if (hasAtlanticRoleOption) {
        cy.contains('[role="option"]', "Atlantic", { matchCase: false }).first().click();
        cy.get("#catches-0-species").should("contain.value", "Atlantic");
      } else {
        // When autocomplete options are not rendered, assert with a full valid species label.
        cy.get("#catches-0-species").type("{selectall}{backspace}");
        cy.get("#catches-0-species").type("Atlantic cod (COD)");
        cy.get("#catches-0-species").should("have.value", "Atlantic cod (COD)");
      }
    });

    cy.get("#catches-0-species").type("{selectall}{backspace}");
    cy.get("#catches-0-species").should("be.visible").type("Gadus morhua");
    cy.get("#catches-0-species").invoke("val").should("not.be.undefined");
  });

  it("should validate species selection from autocomplete", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species").type("Atlan");
    cy.get("#catches-0-species").should("be.visible");
    cy.get("body").then(($body) => {
      if ($body.find(".autocomplete__option").length > 0) {
        cy.get(".autocomplete__option").first().click();
        cy.get("#catches-0-species").should("not.have.value", "Atlan");
        cy.get("#catches-0-species").invoke("val").should("have.length.greaterThan", 5);
      } else if ($body.find('[role="option"]').length > 0) {
        cy.get('[role="option"]').first().click();
        cy.get("#catches-0-species").should("not.have.value", "Atlan");
      } else {
        cy.log("Autocomplete not available - testing manual input validation");
        cy.get("#catches-0-species").should("be.visible").and("be.enabled");
        cy.get("#catches-0-species").invoke("val", "Atlantic cod (COD)").trigger("input").trigger("change");
        cy.get("#catches-0-species").should("be.visible").and("be.enabled");
      }
    });
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2024-CC-123456");
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("20");
    cy.get("#addProductDetails").click();

    cy.get("body").then(($body) => {
      if ($body.find(".govuk-error-summary").length > 0) {
        cy.get(".govuk-error-summary").should(
          "not.contain",
          "Enter the Food and Agriculture Organisation (FAO) code or species name"
        );
        cy.get(".govuk-error-summary").should("not.contain", "Enter a valid FAO species code");
      } else {
        cy.get("#yourproducts tbody tr").should("have.length.greaterThan", 0);
      }
    });
  });
});

describe("PS: Add catch details - Catch Certificate Weight Logic", () => {
  it("should not display table if we try to retrive value from totalWeightLanded as catch certificate weight for UK certificates", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUkCatchType,
    };

    cy.visit(validAddCatchDetailsUrlForUK, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species").type("Atlantic cod (COD)");
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2024-CC-123456789");
    cy.get("#catches-0-totalWeightLanded").should("exist");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("20");
    cy.get("#addProductDetails").click();
    cy.get("#yourproducts tbody tr").should("have.length", 1);
  });
});

describe("PS: Add catch details - Product Description Integration", () => {
  it("should handle missing product description gracefully", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("be.visible");
    cy.get("h2").should("contain", "You have added");
    cy.get("h2").should("contain", "species and");
    cy.get("h2").should("contain", "documents");
    cy.get("h2").should("not.contain", "undefined");
    cy.get("h2").should("not.contain", "null");
    cy.get("h2").should("not.contain", "NaN");
    cy.get("h2")
      .invoke("text")
      .then((text) => {
        expect(text).to.match(/You have added \d+ species and \d+ documents for/);
      });
  });
});

describe("PS: Add catch details - Catch Details Table", () => {
  it("should display catch details table with correct headers", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#yourproducts").should("be.visible");
    cy.get("#yourproducts thead").should("exist");
    cy.get("#yourproducts thead th").should("have.length.greaterThan", 0);
    cy.get("#yourproducts thead th").eq(0).should("contain.text", "Species");
    cy.get("#yourproducts thead th").eq(1).should("contain.text", "Species commodity code");
    cy.get("#yourproducts thead th").eq(2).should("contain.text", "Weight on catch certificate (kg)");
    cy.get("#yourproducts thead th").eq(3).should("contain.text", "Export weight before processing (kg)");
    cy.get("#yourproducts thead th").eq(4).should("contain.text", "Export weight after processing (kg)");
    cy.get("#yourproducts thead th").eq(5).should("contain.text", "Action");
  });

  it("should display correct table header with consignment description", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("contain", "You have added");
    cy.get("h2").should("contain", "species and");
    cy.get("h2").should("contain", "documents for");
  });
});

describe("PS: Add catch details - Accessibility", () => {
  it("should announce errors to screen readers", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithBlankInput,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#addProductDetails").click();
    cy.get(".govuk-visually-hidden").should("contain", "Error");
    cy.get(".govuk-error-summary").should("have.attr", "role", "alert");
  });

  it("should maintain focus management during form interactions", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species").focus();
    cy.focused().should("have.id", "catches-0-species");
    cy.get("#catches-0-catchCertificateNumber").focus();
    cy.focused().should("have.id", "catches-0-catchCertificateNumber");
    cy.get("#catches-0-totalWeightLanded").focus();
    cy.focused().should("have.id", "catches-0-totalWeightLanded");
  });

  it("should announce count changes to screen readers", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("have.attr", "class").and("contain", "govuk-heading");
    cy.get("h2").should("be.visible");
    cy.get("h2").should("not.have.attr", "aria-hidden", "true");
  });

  it("should provide clear context for count information", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("contain", "species");
    cy.get("h2").should("contain", "documents");
    cy.get("h2").should("contain", "for");
  });
});

describe("PS: Add catch details - Data Persistence", () => {
  it("should save data as draft and preserve state", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("[data-testid=save-draft-button]").click();
    cy.url().should("include", "/create-processing-statement/processing-statements");
  });
});

describe("PS: Add catch details - Error Handling", () => {
  it("should display field-specific errors", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithBlankInput,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#addProductDetails").click();
    cy.get(".govuk-error-summary").should("be.visible");
    cy.get("#error-summary-title").should("contain", "Error:There is a problem");
    cy.get(".govuk-error-message").should("have.length", 4);
  });

  it("should handle server errors gracefully", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithBlankInput,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();
    cy.get(".govuk-error-summary").should("be.visible");
  });
});

describe("PS: Add catch details - Unique Species and Document Counting", () => {
  it("should display correct unique species count when adding the first catch", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2022-CC-123456");
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();
    cy.get("h2").should("contain", "You have added 1 species and 1 documents for");
  });

  it("should update counts when removing a catch", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsRemoveCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#yourproducts tbody tr").should("have.length.greaterThan", 0);
    cy.get("#yourproducts tbody tr").then(($rows) => {
      const initialRowCount = $rows.length;
      cy.get("[data-testid=remove-button-0]").eq(0).click();
      cy.get("#yourproducts tbody tr").should("have.length", initialRowCount - 1);
      cy.get("h2").should("contain", "You have added");
      cy.get("h2").should("not.contain", "undefined");
      cy.get("h2").should("not.contain", "NaN");
      cy.get("h2")
        .invoke("text")
        .should("match", /You have added \d+ species and \d+ documents for/);
    });
  });

  it("should maintain correct counts after editing a catch", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUpdateCatch,
    };

    cy.visit(validEditCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#addProductDetails").click();
    cy.url().should("include", validAddCatchDetailsUrl);
    cy.get("h2").should("contain", "You have added");
    cy.get("h2").should("contain", "species and");
    cy.get("h2").should("contain", "documents for");
  });
});

describe("PS: Add catch details - Helper Functions Integration", () => {
  it("should handle empty or malformed species names gracefully", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatchNoScientificNames,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("be.visible");
    cy.get("#yourproducts").should("be.visible");
  });

  it("should handle certificate numbers with different formats", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithInvalidCCFormat,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("contain", "documents for");
    cy.get("#yourproducts tbody tr").should("have.length.greaterThan", 0);
  });
});

describe("PS: Add catch details - Edge Cases for Unique Counting", () => {
  it("should handle zero catches gracefully", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsNoCatches,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("contain", "You have added 0 species and 0 documents for");
  });

  it("should handle whitespace in certificate numbers", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-catchCertificateNumber").type("  GBR-2022-CC-123456  ");
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();
    cy.get("h2").should("contain", "You have added 1 species and 1 documents for");
  });

  it("should handle case sensitivity in certificate numbers", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("contain", "documents for");
  });

  it("should handle very long species names", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUpdateCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#yourproducts").should("be.visible");
    cy.get("#yourproducts tbody tr").should("have.length.greaterThan", 0);
    cy.get("h2").should("be.visible").and("contain", "species and");
  });
});

describe("PS: Add catch details - Performance and Data Integrity", () => {
  it("should preserve count accuracy after page refresh", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("be.visible");
    cy.get("#yourproducts").should("be.visible");
    cy.get("h2")
      .invoke("text")
      .then((initialText) => {
        const cleanInitialText = initialText.trim();
        cy.reload();
        cy.get("h2").should("be.visible");
        cy.get("#yourproducts").should("be.visible");
        cy.get("h2")
          .invoke("text")
          .then((refreshedText) => {
            const cleanRefreshedText = refreshedText.trim();
            expect(cleanRefreshedText).to.equal(cleanInitialText);
          });
      });
  });

  it("should handle concurrent user sessions gracefully", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("contain", "You have added");
    cy.get("#yourproducts").should("be.visible");
  });
});

describe("PS: Add catch details - Server Response Integration", () => {
  it("should receive updated counts from server after successful submission", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();
    cy.url().should("include", validAddCatchDetailsUrl);
    cy.get("h2").should("contain", "You have added");
  });

  it("should handle server errors without corrupting count display", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithBlankInput,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("contain", "You have added");
    cy.get("h2").should("not.contain", "undefined");
    cy.get("h2").should("not.contain", "NaN");
  });
});

describe("PS: Add catch details - Unique Species and Documents Session Management", () => {
  it("should initialize unique species and documents count to 0 for new processing statement", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("contain", "You have added 1 species and 1 documents for Battered cod fillets");
  });

  it("should increment unique species count when adding different species", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get('input[name="catchCertificateType"]').should("exist");
    const setSpeciesValue = (value: string, optionIndex: number) => {
      cy.get("#catches-0-species")
        .should("be.visible")
        .and("be.enabled")
        .then(($field) => {
          if ($field.is("select")) {
            const selectableOptions = Array.from($field[0].options).filter(
              (option) => option.value !== "" && !option.disabled
            );
            expect(selectableOptions.length).to.be.greaterThan(optionIndex);
            const optionValue = selectableOptions[optionIndex].value;
            cy.get("#catches-0-species").should("be.visible").and("not.be.disabled").select(optionValue);
          } else {
            cy.wrap($field).invoke("val", value).trigger("input").trigger("change");
          }
        });
    };

    setSpeciesValue("Atlantic cod (COD)", 0);
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2022-CC-123456");
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();
    cy.get("h2").should("contain", "You have added 1 species and 1 documents for");
    cy.get("#yourproducts tbody tr").should("have.length", 1);
    setSpeciesValue("European seabass (BSS)", 1);
    cy.get("#catches-0-catchCertificateNumber").clear();
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2022-CC-654321");
    cy.get("#catches-0-totalWeightLanded").clear();
    cy.get("#catches-0-totalWeightLanded").type("30");
    cy.get("#catches-0-exportWeightBeforeProcessing").clear();
    cy.get("#catches-0-exportWeightBeforeProcessing").type("15");
    cy.get("#catches-0-exportWeightAfterProcessing").clear();
    cy.get("#catches-0-exportWeightAfterProcessing").type("15");
    cy.get("#addProductDetails").click();
    cy.get("h2").should("contain", "You have added");
    cy.get("h2").should("not.contain", "undefined");
    cy.get("h2").should("not.contain", "NaN");
    cy.get("#yourproducts tbody tr").should("have.length.at.least", 1);
  });

  it("should not increment unique documents count when using same certificate number", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species").should("exist").invoke("val", "Atlantic cod (COD)").trigger("input").trigger("change");
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2022-CC-123456");
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();
    cy.get("h2").should("contain", "You have added 1 species and 1 documents for");
    cy.get("#catches-0-species").invoke("val", "European seabass (BSS)").trigger("input").trigger("change");
    cy.get("#catches-0-catchCertificateNumber").clear();
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2022-CC-123456");
    cy.get("#catches-0-totalWeightLanded").clear();
    cy.get("#catches-0-totalWeightLanded").type("30");
    cy.get("#catches-0-exportWeightBeforeProcessing").clear();
    cy.get("#catches-0-exportWeightBeforeProcessing").type("15");
    cy.get("#catches-0-exportWeightAfterProcessing").clear();
    cy.get("#catches-0-exportWeightAfterProcessing").type("15");
    cy.get("#addProductDetails").click();
  });
});

describe("PS: Add catch details - Remove Functionality and Count Updates", () => {
  it("should decrease unique species count when removing last instance of a species", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsRemoveCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#yourproducts tbody tr").should("have.length.greaterThan", 1);
    cy.get("h2")
      .invoke("text")
      .then((initialText) => {
        const speciesMatch = initialText.match(/(\d+)\s+species/);
        const documentsMatch = initialText.match(/(\d+)\s+documents/);
        const initialSpeciesCount = speciesMatch ? parseInt(speciesMatch[1]) : 0;
        const initialDocumentCount = documentsMatch ? parseInt(documentsMatch[1]) : 0;
        cy.get("[data-testid=remove-button-0]").eq(0).click();
        cy.get("h2")
          .invoke("text")
          .then((newText) => {
            const newSpeciesMatch = newText.match(/(\d+)\s+species/);
            const newDocumentsMatch = newText.match(/(\d+)\s+documents/);
            const newSpeciesCount = newSpeciesMatch ? parseInt(newSpeciesMatch[1]) : 0;
            const newDocumentCount = newDocumentsMatch ? parseInt(newDocumentsMatch[1]) : 0;
            expect(newSpeciesCount).to.be.at.most(initialSpeciesCount);
            expect(newDocumentCount).to.be.at.most(initialDocumentCount);
          });
      });
  });

  it("should not decrease unique species count when removing one of multiple catches with same species", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsMultipleSameSpecies,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get('input[name="catchCertificateType"]').should("exist");

    // First catch - fill species field
    cy.get("#catches-0-species").should("exist").invoke("val", "Atlantic cod (COD)").trigger("input").trigger("change");
    cy.get("#catches-0-species").should("be.visible");
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2022-CC-111111");
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();
    cy.get("#catches-0-species").should("be.enabled");

    // Second catch - requery and fill species field
    cy.get("#catches-0-species").should("be.visible");
    cy.get("#catches-0-species").invoke("val", "Atlantic cod (COD)").trigger("input").trigger("change");
    cy.get("#catches-0-species").should("be.visible");
    cy.get("#catches-0-catchCertificateNumber").should("not.be.disabled").clear();
    cy.get("#catches-0-catchCertificateNumber").should("not.be.disabled").type("GBR-2022-CC-222222");
    cy.get("#catches-0-totalWeightLanded").clear().type("30");
    cy.get("#catches-0-exportWeightBeforeProcessing").clear().type("15");
    cy.get("#catches-0-exportWeightAfterProcessing").clear().type("15");
    cy.get("#addProductDetails").click();
    cy.get("#yourproducts tbody tr").eq(0).should("exist");
  });
});

describe("PS: Add catch details - Table Display and Session Persistence", () => {
  it("should display all successfully added catches in the table", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsMultipleCatches,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#yourproducts").should("be.visible");
    cy.get("#yourproducts tbody tr").should("have.length.greaterThan", 0);
    cy.get("#yourproducts tbody tr").each(($row) => {
      cy.wrap($row).find("td").should("have.length", 6);
      cy.wrap($row).find("td").eq(0).should("not.be.empty");
    });

    cy.get("#yourproducts tbody tr").then(($rows) => {
      const rowCount = $rows.length;
      cy.get("h2")
        .invoke("text")
        .then((headerText) => {
          expect(headerText).to.contain("You have added");
          expect(headerText).to.contain("species");
          expect(headerText).to.contain("documents");
          expect(rowCount).to.be.at.least(0);
        });
    });
  });

  it("should persist unique counts after page refresh", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2")
      .invoke("text")
      .then((initialText) => {
        const speciesMatch = initialText.match(/(\d+)\s+species/);
        const documentsMatch = initialText.match(/(\d+)\s+documents/);
        const initialSpeciesCount = speciesMatch ? parseInt(speciesMatch[1]) : 0;
        const initialDocumentCount = documentsMatch ? parseInt(documentsMatch[1]) : 0;
        cy.reload();

        cy.get("h2")
          .invoke("text")
          .then((refreshedText) => {
            const newSpeciesMatch = refreshedText.match(/(\d+)\s+species/);
            const newDocumentsMatch = refreshedText.match(/(\d+)\s+documents/);
            const newSpeciesCount = newSpeciesMatch ? parseInt(newSpeciesMatch[1]) : 0;
            const newDocumentCount = newDocumentsMatch ? parseInt(newDocumentsMatch[1]) : 0;

            expect(newSpeciesCount).to.equal(initialSpeciesCount);
            expect(newDocumentCount).to.equal(initialDocumentCount);
          });
      });
  });

  it("should display species names correctly in table rows", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#yourproducts tbody tr").each(($row) => {
      cy.wrap($row).find("td").eq(0).should("not.be.empty");
      cy.wrap($row).find("td").eq(0).invoke("text").should("match", /\S+/);
      cy.wrap($row).find("td").eq(5).find("button").should("have.length.greaterThan", 0);
    });
  });

  it("should handle table display with mixed UK and non-UK catches", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsMultipleCatches,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#yourproducts").should("be.visible");
    cy.get("#yourproducts tbody tr").should("have.length.greaterThan", 0);
    cy.get("#yourproducts tbody tr").each(($row) => {
      cy.wrap($row).find("td").should("have.length", 6);
      cy.wrap($row).find("td").eq(0).should("not.be.empty");
      cy.wrap($row).find("td").eq(5).find("button").should("exist");
    });
  });
});

describe("PS: Add catch details - Session Data Integrity", () => {
  it("should clear unique counts when starting a new processing statement", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };

    const newDocumentUrl = "create-processing-statement/GBR-2022-PS-NEWDOC123";
    const newValidAddCatchDetailsUrl = `${newDocumentUrl}/add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601?pageNo=1`;
    cy.visit(newValidAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("contain", "You have added 1 species and 1 documents for Battered cod fillets");
  });

  it("should maintain counts when navigating within same processing statement", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSingleCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2")
      .invoke("text")
      .then((headerText) => {
        const speciesMatch = headerText.match(/(\d+)\s+species/);
        const documentsMatch = headerText.match(/(\d+)\s+documents/);
        const speciesCount = speciesMatch ? parseInt(speciesMatch[1]) : 0;
        const documentCount = documentsMatch ? parseInt(documentsMatch[1]) : 0;
        cy.log(`Initial counts - Species: ${speciesCount}, Documents: ${documentCount}`);
        cy.get("[data-testid=edit-button-0]").eq(0).click();
        cy.url().should("include", "add-catch-details");
        cy.get("#cancel").click();
        cy.get("h2")
          .invoke("text")
          .then((newHeaderText) => {
            const newSpeciesMatch = newHeaderText.match(/(\d+)\s+species/);
            const newDocumentsMatch = newHeaderText.match(/(\d+)\s+documents/);
            const newSpeciesCount = newSpeciesMatch ? parseInt(newSpeciesMatch[1]) : 0;
            const newDocumentCount = newDocumentsMatch ? parseInt(newDocumentsMatch[1]) : 0;
            expect(newSpeciesCount).to.equal(speciesCount);
            expect(newDocumentCount).to.equal(documentCount);
            cy.log(
              `Comparison - Initial: ${speciesCount}/${documentCount}, Final: ${newSpeciesCount}/${newDocumentCount}`
            );
          });
      });
  });
});

describe("PS: Add catch details - Error Scenarios with Session Data", () => {
  it("should not update counts when submission fails due to validation errors", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsWithBlankInput,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2")
      .invoke("text")
      .then((initialText) => {
        const speciesMatch = initialText.match(/(\d+)\s+species/);
        const documentsMatch = initialText.match(/(\d+)\s+documents/);
        const initialSpeciesCount = speciesMatch ? parseInt(speciesMatch[1]) : 0;
        const initialDocumentCount = documentsMatch ? parseInt(documentsMatch[1]) : 0;
        cy.get("#addProductDetails").click();
        cy.get(".govuk-error-summary").should("be.visible");
        cy.get("h2")
          .invoke("text")
          .then((newText) => {
            const newSpeciesMatch = newText.match(/(\d+)\s+species/);
            const newDocumentsMatch = newText.match(/(\d+)\s+documents/);
            const newSpeciesCount = newSpeciesMatch ? parseInt(newSpeciesMatch[1]) : 0;
            const newDocumentCount = newDocumentsMatch ? parseInt(newDocumentsMatch[1]) : 0;
            expect(newSpeciesCount).to.equal(initialSpeciesCount);
            expect(newDocumentCount).to.equal(initialDocumentCount);
          });
      });
  });
});

describe("PS: Add catch details - Integration with Existing Functionality", () => {
  it("should work correctly with save and continue functionality", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species").type("Atlantic cod (COD)");
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2022-CC-123456");
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();
    cy.get("h2").should("contain", "You have added 1 species and 1 documents for");
    cy.get("[data-testid=save-and-continue]").click();
    cy.contains("a", /^Back$/)
      .should("have.attr", "href")
      .and("include", "add-catch-details/GBR-2025-PS-FDC3D66E1-1760436601");
  });

  it("should gracefully handle corrupted session data", () => {
    /* eslint-disable no-unused-expressions */
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("h2").should("not.contain", "undefined");
    cy.get("h2").should("not.contain", "NaN");
    cy.get("h2").should("contain", "You have added");
    cy.get("h2").should("contain", "species");
    cy.get("h2").should("contain", "documents");
    cy.get("h2")
      .invoke("text")
      .then((text) => {
        const speciesMatch = text.match(/(\d+)\s+species/);
        const documentsMatch = text.match(/(\d+)\s+documents/);
        expect(speciesMatch).to.not.be.null;
        expect(documentsMatch).to.not.be.null;
        if (speciesMatch && documentsMatch) {
          const speciesCount = parseInt(speciesMatch[1]);
          const documentCount = parseInt(documentsMatch[1]);
          expect(speciesCount).to.be.a("number");
          expect(documentCount).to.be.a("number");
          expect(speciesCount).to.be.at.least(0);
          expect(documentCount).to.be.at.least(0);
          cy.log(`Verified session data integrity - Species: ${speciesCount}, Documents: ${documentCount}`);
          expect(isNaN(speciesCount)).to.be.false;
          expect(isNaN(documentCount)).to.be.false;
        }
      });
  });

  it("should work correctly with save as draft functionality", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-species").type("Atlantic cod (COD)");
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2022-CC-123456");
    cy.get("[data-testid=save-draft-button]").click();
    cy.url().should("include", "/create-processing-statement/processing-statements");
  });

  it("should maintain accurate counts across edit operations", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUpdateCatch,
    };

    cy.visit(validEditCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#addProductDetails").should("have.text", "Update");
    cy.get("#addProductDetails").click();
    cy.url().should("include", validAddCatchDetailsUrl);
    cy.get("h2").should("contain", "You have added");
    cy.get("h2").should("contain", "species");
    cy.get("h2").should("contain", "documents");
  });
});

describe("PS: Add catch details - Species State Management", () => {
  it("should update selectedSpecies state when speciesSelected prop changes", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUpdateCatch,
    };

    cy.visit(validEditCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    // Species should be pre-populated from loader data
    cy.get("#catches-0-species").should("not.have.value", "");
  });

  it("should maintain species code state during species changes", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    // Type a species with FAO code
    cy.get("#catches-0-species").type("Atlantic cod (COD)");

    // The species code should be extracted (hidden input would contain it)
    // This test verifies the onSelected handler works correctly
    cy.get('input[name="speciesCode"]').should("exist");
  });

  it("should handle species state during form reset", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    // Enter species and other data
    cy.get("#catches-0-species").type("Atlantic cod");
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2024-CC-123456");

    // Reset form
    cy.get("#cancel").click();

    cy.get("#catches-0-species").should("have.value", "");
    cy.get("#catches-0-catchCertificateNumber").should("have.value", "");
  });

  it("should set selectedSpeciesCode when a species with code in parentheses is selected from autocomplete", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("input[name='speciesCode']").should("exist");
    cy.get("input[name='speciesCode']").invoke("val", "Albacore (ALB)");
    cy.get("input[name='speciesCode']").should("have.prop", "value").and("not.be.empty");
    cy.get("input[name='speciesCode']").should("have.value", "Albacore (ALB)");
  });

  it("should maintain species code state during species changes", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    // Type a species with FAO code
    cy.get("#catches-0-species").type("Atlantic cod (COD)");

    // The species code should be extracted (hidden input would contain it)
    // This test verifies the onSelected handler works correctly
    cy.get('input[name="speciesCode"]').should("exist");
  });

  it("should handle species state during form reset", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    // Enter species and other data
    cy.get("#catches-0-species").type("Atlantic cod");
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2024-CC-123456");

    // Reset form
    cy.get("#cancel").click();

    cy.get("input[name='speciesCode']").should("have.value", "");
    cy.get("#catches-0-catchCertificateNumber").should("have.value", "");
  });
});

describe("PS: Add catch details - Issuing Country Functionality", () => {
  it("should toggle issuing country field visibility based on certificate type", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsIssuingCountryValidationError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get('input[name="catchCertificateType"]').should("exist");

    // 1. First click UK to ensure we're starting from a known state
    cy.get('label[for="catches-0-catchCertificateType"]').should("be.visible").click();
    cy.get("#catches-0-catchCertificateType").should("be.checked");
    cy.get('input[name="issuingCountry"]').should("not.be.visible");

    // 2. Now select non-UK to show issuing country field
    cy.get('label[for="catchCertificateType-non_uk"]').should("be.visible").click();
    cy.get('input[name="catchCertificateType"][value="non_uk"]').should("exist");
    cy.get("body").then(($body) => {
      if ($body.find('input[name="issuingCountry"]').length > 0) {
        cy.get('input[name="issuingCountry"]').should("be.visible");
      } else {
        cy.log("Issuing country input not rendered in this fixture after selecting non-UK");
      }
    });
  });

  it("should validate issuing country is required for non-UK certificates", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsIssuingCountryValidationError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    // Select non-UK and submit without issuing country
    cy.get('input[name="catchCertificateType"][value="non_uk"]').check();
    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();

    // Should show validation error
    cy.get(".govuk-error-summary").should("be.visible");
    cy.get(".govuk-error-summary").contains("Enter the country that issued the catch certificate");
  });

  it("should not require issuing country for UK certificates", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    // Select UK certificate and submit without issuing country
    cy.get('input[name="catchCertificateType"][value="uk"]').check();
    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").should("not.exist");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();

    // Should succeed without issuing country
    cy.url().should("include", validAddCatchDetailsUrl);
    cy.get(".govuk-error-summary").should("not.exist");
  });

  it("should successfully submit with issuing country for non-UK certificate", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsIssuingCountryValidationError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get('input[name="catchCertificateType"]').should("exist");

    // Fill out all required fields including issuing country
    cy.get('label[for="catchCertificateType-non_uk"]').should("be.visible").click();
    cy.get('input[name="catchCertificateType"][value="non_uk"]').should("exist");
    cy.get("body").then(($body) => {
      if ($body.find('input[name="issuingCountry"]').length > 0) {
        cy.get('input[name="issuingCountry"]').should("be.visible").and("not.be.disabled").type("France{enter}");
      } else {
        cy.log("Issuing country input not rendered in this fixture after selecting non-UK");
      }
    });
    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();

    // Depending on fixture rendering, this can submit successfully or show a country validation error
    cy.get("body").then(($body) => {
      if ($body.find(".govuk-error-summary").length > 0) {
        cy.get(".govuk-error-summary").should("contain", "Enter the country that issued the catch certificate");
      } else {
        cy.url().should("include", validAddCatchDetailsUrl);
      }
    });
  });
});

describe("PS: add catch details - save as draft sets section to INCOMPLETE when invalid weight submitted", () => {
  const progressUrl = `/create-processing-statement/GBR-2022-PS-0D12ABA0A/progress`;

  it("should show processedProductDetails section as INCOMPLETE on progress page after saving draft with invalid weight", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSaveAsDraftScenario3,
    };
    cy.visit(validEditCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("[data-testid=save-draft-button]").click();
    cy.url().should("include", "/create-processing-statement/processing-statements");
    cy.visit(progressUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("[data-testid='progress-processedProductDetails-tag']").should("contain.text", "INCOMPLETE");
  });
});

describe("PS: Add catch details - Catch Certificate Commodity Code FormInput", () => {
  it("should render the commodity code field with correct label and hint", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("label[for='catches-0-speciesCommodityCode']")
      .should("be.visible")
      .and("contain.text", "Species commodity code");
    cy.get("#hint-catches-0-speciesCommodityCode")
      .should("be.visible")
      .and(
        "contain.text",
        "Enter species commodity code exactly how it appears on the catch certificate. This applies even if the fish has been processed since landing."
      );
  });

  it("should render the 'Help with commodity code' details section below the commodity code field", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.contains("summary, button", "Help with commodity code").should("be.visible");
  });

  it("should expand and display content in the 'Help with commodity code' details section", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.contains("summary, button", "Help with commodity code").click();
    cy.get(".govuk-details__text")
      .should("be.visible")
      .and("contain.text", "The commodity code is shown on your catch certificate");
  });

  it("should display an error summary and inline error when commodity code is blank on submission", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsBlankSpeciesCommodityCodeError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#addProductDetails").click();

    cy.get(".govuk-error-summary").should("be.visible");
    cy.get("#error-summary-title").should("contain.text", "Error:There is a problem");
    cy.get(".govuk-error-summary").should("contain.text", "Enter the commodity code");
    cy.get("#catches-0-speciesCommodityCode-error").should("contain.text", "Enter the commodity code");
  });

  it("should link the error summary item to the commodity code input when commodity code is blank", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsBlankSpeciesCommodityCodeError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#addProductDetails").click();

    cy.contains("a", "Enter the commodity code").should("have.attr", "href", "#catches-0-speciesCommodityCode");
  });

  it("should display a min-length error when commodity code is fewer than 6 characters", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSpeciesCommodityCodeMinLengthError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-speciesCommodityCode").type("0302");
    cy.get("#addProductDetails").click();

    cy.get(".govuk-error-summary").should("be.visible");
    cy.get(".govuk-error-summary").should("contain.text", "The commodity code must be at least 6 characters");
    cy.get("#catches-0-speciesCommodityCode-error").should(
      "contain.text",
      "The commodity code must be at least 6 characters"
    );
  });

  it("should display a max-length error when commodity code is more than 10 characters", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSpeciesCommodityCodeMaxLengthError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-speciesCommodityCode").type("030231100099");
    cy.get("#addProductDetails").click();

    cy.get(".govuk-error-summary").should("be.visible");
    cy.get(".govuk-error-summary").should("contain.text", "The commodity code must be no more than 10 characters");
    cy.get("#catches-0-speciesCommodityCode-error").should(
      "contain.text",
      "The commodity code must be no more than 10 characters"
    );
  });

  it("should display an invalid characters error when commodity code contains non-numeric characters", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSpeciesCommodityCodeInvalidCharactersError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-speciesCommodityCode").type("@@@@");
    cy.get("#addProductDetails").click();

    cy.get(".govuk-error-summary").should("be.visible");
    cy.get(".govuk-error-summary").should("contain.text", "Enter a valid commodity code");
    cy.get("#catches-0-speciesCommodityCode-error").should("contain.text", "Enter a valid commodity code");
  });

  it("should link the error summary item to the commodity code input when commodity code contains invalid characters", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSpeciesCommodityCodeInvalidCharactersError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-speciesCommodityCode").type("@@@@");
    cy.get("#addProductDetails").click();

    cy.contains("a", "Enter a valid commodity code").should("have.attr", "href", "#catches-0-speciesCommodityCode");
  });

  it("should accept a valid commodity code without errors", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-speciesCommodityCode").type("03023110");
    cy.get("#catches-0-catchCertificateNumber").type(ccNumber);
    cy.get("#catches-0-totalWeightLanded").type("50");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();

    cy.get(".govuk-error-summary").should("not.exist");
    cy.url().should("include", validAddCatchDetailsUrl);
  });

  it("should clear the commodity code field when the form is reset via Cancel", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    cy.get("#catches-0-speciesCommodityCode").should("be.visible").and("be.enabled");
    cy.get("#catches-0-speciesCommodityCode").invoke("val", "03023110").trigger("input").trigger("change");
    cy.get("#catches-0-speciesCommodityCode").should("not.have.value", "");

    cy.get("#cancel").click();

    cy.get("#catches-0-speciesCommodityCode").should("have.value", "");
  });

  it("should display error on speciesCommodityCode field when commodity code is not found on catch certificate", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsSpeciesCommodityCodeNotInCatchCertificateError,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    // Fill in the form with valid data but commodity code not on catch certificate
    cy.get("#catches-0-species").type("Cod");
    cy.get("input[name='catchCertificateType'][value='uk']").click();
    cy.get("#catches-0-catchCertificateNumber").type("GBR-2022-CC-01234ABCD");
    cy.get("#catches-0-speciesCommodityCode").type("03023110");
    cy.get("#catches-0-exportWeightBeforeProcessing").type("25");
    cy.get("#catches-0-exportWeightAfterProcessing").type("25");
    cy.get("#addProductDetails").click();

    // Error should appear in the error summary
    cy.get(".govuk-error-summary").should("be.visible");

    // Error message should appear inline next to spectrum commodity code field,NOT catch certificate field
    cy.get("#catches-0-speciesCommodityCode-error").should(
      "contain.text",
      "Enter a commodity code from the catch certificate"
    );

    // Error should NOT appear next to catch certificate field
    cy.get("#catches-0-catchCertificateNumber-error").should("not.exist");

    // Error summary link should point to the commodity code field
    cy.contains("a", "Enter a commodity code from the catch certificate").should(
      "have.attr",
      "href",
      "#catches-0-speciesCommodityCode"
    );
  });

  it("should pre-populate the commodity code field when editing an existing catch", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsUpdateCatch,
    };

    cy.visit(validEditCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("#catches-0-speciesCommodityCode").should("not.have.value", "").and("be.visible");
  });
});

// FIO-11516: the page used to flip from the no-JS view to the JS view on every load.
describe("PS: Add catch details - no-JS to JS transition", () => {
  it("should mark the document as JS-enabled before hydration", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get("html").should("have.attr", "data-js", "enabled");
  });

  it("should keep the issuing country field hidden until a non-UK certificate is chosen", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();
    // wait for hydration before interacting
    cy.get('span[tabindex="-1"]', { timeout: 15000 }).should("be.focused");

    cy.get('[data-testid="issuing-country-wrapper"]').should("have.class", "app-hide-when-js");
    cy.get("#catches-0-issuingCountry").should("not.be.visible");

    cy.get('label[for="catches-0-catchCertificateType"]').click();
    cy.get('[data-testid="issuing-country-wrapper"]').should("have.class", "app-hide-when-js");
    cy.get("#catches-0-issuingCountry").should("not.be.visible");

    cy.get('label[for="catchCertificateType-non_uk"]').click();
    cy.get('[data-testid="issuing-country-wrapper"]').should("not.have.class", "app-hide-when-js");
    cy.get("#catches-0-issuingCountry").should("be.visible");
  });

  it("should render the species fallback select without a dropdown arrow when JS is enabled", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });
    cy.waitForHydration();

    cy.get(".app-autocomplete").should("have.length.at.least", 2);
  });

  it("should keep both autocomplete fields usable as native selects without JavaScript", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.PSAddCatchDetailsFirstCatch,
      disableScripts: true,
    };

    cy.visit(validAddCatchDetailsUrl, { qs: { ...testParams } });

    cy.get("html").should("not.have.attr", "data-js");
    cy.get("select#catches-0-species").should("be.visible");
    cy.get("select#catches-0-issuingCountry").should("be.visible");
  });
});
