import { type ITestParams, TestCaseId } from "~/types";

const sdPageUrl = "create-non-manipulation-document/GBR-2022-SD-F71D98A30/what-storage-facility-address";

// Typing before hydration completes lets React re-render the form and drop the typed values.
const clickEnterAddressManually = () => {
  cy.waitForHydration();
  cy.findByText(/^Enter the address manually$/).click();
};

describe("SD: What storage facility address page", () => {
  beforeEach(() => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddress,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });
  });

  it("should render the expected header", () => {
    cy.contains("a", /^Create a UK non-manipulation document$/)
      .should("be.visible")
      .should("have.attr", "href", "/create-non-manipulation-document/non-manipulation-documents");

    cy.get(".govuk-heading-xl").contains("What is the storage facility address?");
  });

  it("should render a back link to storage facility search", () => {
    cy.findByRole("link", { name: "Back" })
      .should("be.visible")
      .and("have.attr", "href", "/create-non-manipulation-document/GBR-2022-SD-F71D98A30/add-storage-facility");
  });

  it("should render the buttons texts", () => {
    cy.get(".govuk-button-group button").contains("Cancel").should("be.visible");
    cy.get('[data-testid="findaddress"]').should("be.visible").contains("Find address");
  });

  it("should render the input label and hint text", () => {
    cy.get("div .govuk-hint")
      .contains(
        "If you cannot find the address or you need to add a non-UK address, click the link 'Enter the address manually'"
      )
      .should("be.visible");
  });
});

describe("SD: Entering the address manually", () => {
  beforeEach(() => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressManualEntry,
    };
    cy.visit(sdPageUrl, { qs: { ...testParams } });
    clickEnterAddressManually();
  });

  it("should render header", () => {
    cy.get(".govuk-heading-xl").should("be.visible").contains("What is the storage facility address?");
  });

  it("should render all input fields", () => {
    cy.contains("label", "Sub-building name").should("be.visible");
    cy.contains("label", "Building number").should("be.visible");
    cy.contains("label", "Building name").should("be.visible");
    cy.contains("label", "Street name").should("be.visible");
    cy.contains("label", "Town or city").should("be.visible");
    cy.contains("label", "County/state/province (optional)").should("be.visible");
    cy.contains("label", "Postcode").should("be.visible");
    cy.contains("label", "Country").should("be.visible");
  });

  it("should render form button", () => {
    cy.contains("[data-testid='continue']", "Continue").should("be.visible");
    cy.contains("[data-testid='cancel']", "Cancel").should("be.visible");
  });
});

describe("SD: Entering the address manually with errors", () => {
  it("should display errors on empty form submitted", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressPostcodeEmptyError,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });
    clickEnterAddressManually();

    cy.get("[data-testid=continue]").click();

    cy.url().should("include", "what-storage-facility-address");
    cy.get(".govuk-error-summary").should("be.visible");
  });

  it("should display errors on submission invalid value", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressWithSubBuildingError,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });
    clickEnterAddressManually();

    cy.get("#subBuildingName").type("#$!!&&");
    cy.get("[data-testid=continue]").click();

    cy.url().should("include", "what-storage-facility-address");
    cy.get(".govuk-error-message").should("be.visible");
    cy.get(".govuk-error-summary").contains(
      "SubBuilding name must only contain letters, numbers, apostrophes, hyphens, periods, commas, spaces, ampersands, exclamation marks and forward slashes"
    );
  });

  it("should display errors on only required value submitted", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressPostcodeEmptyError,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });
    clickEnterAddressManually();

    cy.get("[data-testid=continue]").click();

    cy.url().should("include", "what-storage-facility-address");
    cy.get(".govuk-error-summary").should("be.visible");
    cy.get(".govuk-error-summary").contains("Enter the town or city");
    cy.get(".govuk-error-summary").contains("Select a country from the list");
    cy.get(".govuk-error-summary").contains("Enter a postcode");
  });

  it("should not display errors on validation passed", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddress,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });
    clickEnterAddressManually();

    cy.get("#subBuildingName").type("Test Bldg");
    cy.get("#buildingNumber").type("123");
    cy.get("#buildingName").type("Test Villa");
    cy.get("#streetName").type("Street 1");
    cy.get("#townCity").type("Test");
    cy.get("#county").type("Test");
    cy.get("#postcode").type("12345");
    cy.get("#country").type("Albania");

    cy.get("[data-testid=continue]").click();
    cy.url().should("include", "/add-storage-facility");
    cy.get(".govuk-error-summary").should("not.exist");
  });

  it("should redirect to the forbidden page if the user is unauthorised", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressWith403,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });
    clickEnterAddressManually();

    cy.location("pathname", { timeout: 30000 }).then((pathname) => {
      if (pathname.includes("/forbidden")) {
        cy.contains(".govuk-heading-xl", "Forbidden", { timeout: 30000 }).should("be.visible");
        return;
      }

      cy.get("#subBuildingName").type("Test Bldg");
      cy.get("#buildingNumber").type("123");
      cy.get("#buildingName").type("Test Villa");
      cy.get("#streetName").type("Street 1");
      cy.get("#townCity").type("Test");
      cy.get("#county").type("Test");
      cy.get("#postcode").type("12345");
      cy.get("#country").type("Albania");

      cy.get("[data-testid=continue]").click();
      cy.location("pathname", { timeout: 30000 }).should("include", "/forbidden");
      cy.contains(".govuk-heading-xl", "Forbidden", { timeout: 30000 }).should("be.visible");
    });
  });
});

describe("SD: On Selected Address", () => {
  it("should populate selected address into form", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddress,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });

    cy.get("input[name=postcode]").type("12345");
    cy.get("#findaddress").click();
    cy.get("#selectAddress").should("be.visible");

    const option = "MMO, LANCASTER HOUSE, HAMPSHIRE COURT, NEWCASTLE UPON TYNE, NE4 7YH";
    cy.contains("#selectAddress option", option);
    cy.get("#selectAddress").select(option);
    cy.get("#getaddress").click();

    cy.get("#subBuildingName").should("have.value", "MMO");
    cy.get("#buildingName").should("have.value", "LANCASTER HOUSE");
    cy.get("#streetName").should("have.value", "HAMPSHIRE COURT");
    cy.get("#townCity").should("have.value", "NEWCASTLE UPON TYNE");
    cy.get("#county").should("have.value", "TYNESIDE");
    cy.get("#postcode").should("have.value", "NE4 7YH");
    cy.get("#country").should("have.value", "ENGLAND");
  });

  it("should display an error if trying to continue without selecting an address", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddress,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });

    cy.get("input[name=postcode]").type("12345");
    cy.get("#findaddress").click();
    cy.get("#getaddress").click();

    cy.contains("span", "Select an address to continue").should("be.visible");
    cy.get(".govuk-error-message").should("be.visible");
  });

  it("should go back to postcode input to allow searching for a different postcode", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddress,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });

    cy.get("input[name=postcode]").type("12345");
    cy.get("#findaddress").click();

    cy.get("input[name=postcode]").should("not.be.visible");

    cy.get("[data-testid=change-postcode]").click();

    cy.get("input[name=postcode]").should("be.visible");
  });

  it("should display error if no postcode has been entered", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressPostcodeEmptyError,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });

    cy.get("#findaddress").click();

    cy.findByRole("link", { name: "Error: Enter a postcode" }).should("be.visible");
    cy.get(".govuk-error-summary").should("be.visible");
  });

  it("should display error if the entered postcode is invalid", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressPostcodeInvalidError,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });

    cy.get("#findaddress").click();

    cy.findByRole("link", {
      name: "Error: Postcode must be between 5 and 8 characters, and contain only letters, numbers, spaces, hyphens and commas",
    }).should("be.visible");
    cy.get(".govuk-error-summary").should("be.visible");
  });

  it("should go back to add-storage-document-details if cancelling postcode search", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddress,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });

    cy.get("[data-testid=cancel]").click();

    cy.url().should("include", "/add-storage-facility");
  });
});

describe("SD: Entering the address manually starts from a blank form", () => {
  it("should not pre-populate address fields from the stored document", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressStoredAddressNotPrefilled,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });
    clickEnterAddressManually();

    cy.get("#buildingNumber").should("have.value", "");
    cy.get("#buildingName").should("have.value", "");
    cy.get("#subBuildingName").should("have.value", "");
    cy.get("#streetName").should("have.value", "");
    cy.get("#townCity").should("have.value", "");
    cy.get("#county").should("have.value", "");
    cy.get("#postcode").should("have.value", "");
    cy.get("#country").should("have.value", "United Kingdom of Great Britain and Northern Ireland");
  });

  it("should only contain what the user types, with nothing from the stored address appended", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressStoredAddressNotPrefilled,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });
    clickEnterAddressManually();

    cy.get("#townCity").type("Newcastle");
    cy.get("#townCity").should("have.value", "Newcastle");
  });
});

describe("SD: Entering the address manually replaces the saved storage facility", () => {
  const documentNumber = "GBR-2022-SD-F71D98A30";
  const checkYourInformationUri = `/create-non-manipulation-document/${documentNumber}/check-your-information`;

  const enterManualAddress = () => {
    clickEnterAddressManually();

    // Inputs stay disabled until the page hydrates.
    cy.get("#buildingNumber").should("not.be.disabled").type("123");
    cy.get("#streetName").type("Street 1");
    cy.get("#townCity").type("Test");
    cy.get("#postcode").type("12345");
    cy.get("#country").type("Albania");

    cy.get("[data-testid=continue]").click();
  };

  it("should not keep the previously saved facility once a manual address is entered", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressReplacesSavedFacility,
    };

    cy.visit(sdPageUrl, { qs: { ...testParams } });
    enterManualAddress();

    cy.url().should("include", "/add-storage-facility");
    cy.get('[data-testid="selected-facility"]').should("contain.text", "Street 1");
    cy.get('[data-testid="selected-facility"]').should("not.contain.text", "Test Cold Store");
    cy.get('[data-testid="selected-facility"]').should("not.contain.text", "UK/5555/CS");
  });

  it("should carry the check your information return link through the manual address journey", () => {
    const testParams: ITestParams = {
      testCaseId: TestCaseId.SDStorageFacilityAddressReplacesSavedFacility,
    };

    cy.visit(`/create-non-manipulation-document/${documentNumber}/add-storage-facility`, {
      qs: { ...testParams, nextUri: checkYourInformationUri },
    });
    cy.get("[data-testid=manual-entry-button]", { timeout: 20000 }).click();

    cy.url().should("include", "/what-storage-facility-address");
    cy.url().should("include", `nextUri=${encodeURIComponent(checkYourInformationUri)}`);
    enterManualAddress();

    cy.url().should("include", "/add-storage-facility");
    cy.url().should("include", `nextUri=${encodeURIComponent(checkYourInformationUri)}`);
    cy.get('[data-testid="selected-facility"]').should("contain.text", "Street 1");

    cy.get("[data-testid=save-and-continue]").click();

    cy.url().should("include", "/add-storage-facility-details");
    cy.url().should("include", `nextUri=${encodeURIComponent(checkYourInformationUri)}`);
  });
});
