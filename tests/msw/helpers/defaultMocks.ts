import { rest } from "msw";
import server from "../server";
import {
  NOTIFICATION_URL,
  COUNTRIES_URL,
  getAddExporterDetailsUrl,
  USER_ATTRIBUTES,
  COMMODITY_CODES,
  GET_PROCESSING_STATEMENT,
  mockGetIdmUserDetails,
  mockGetIdmAddressDetails,
  mockApprovedFoodEstablishmentsTokenUrl,
  mockApprovedFoodEstablishmentsSearchUrl,
} from "~/urls.server";

import empty from "@/fixtures/empty.json";
import countries from "@/fixtures/referenceDataApi/countries.json";
import dynamixUserDetails from "@/fixtures/dynamixApi/userDetails.json";
import dynamixAddresses from "@/fixtures/dynamixApi/addresses.json";
import userAttributes from "@/fixtures/userAttributesApi/getUserAttributes.json";
import commodities from "@/fixtures/referenceDataApi/commodites.json";
import processingStatement from "@/fixtures/processingStatementApi/processingStatement.json";

const token = {
  access_token: "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  token_type: "Bearer",
  expires_in: 3600,
  refresh_token: "def50200a1b2c3d4e5f6...",
  scope: "openid profile email",
};

const setupDefaultMocks = () =>
  [
    rest.get(NOTIFICATION_URL, (req, res, ctx) => res(ctx.status(204))),
    rest.get(COUNTRIES_URL, (req, res, ctx) => {
      const isoCodeAlpha2 = req.url.searchParams.get("isoCodeAlpha2")?.trim();
      const payload = isoCodeAlpha2
        ? countries.filter((country) => country.isoCodeAlpha2 === isoCodeAlpha2)
        : countries;

      return res(ctx.json(payload));
    }),
    rest.get(getAddExporterDetailsUrl("catchCertificate"), (req, res, ctx) => res(ctx.json(empty))),
    rest.get(getAddExporterDetailsUrl(null as never), (req, res, ctx) => res(ctx.json(empty))),
    rest.get(mockGetIdmUserDetails, (req, res, ctx) => res(ctx.json(dynamixUserDetails))),
    rest.get(mockGetIdmAddressDetails, (req, res, ctx) => res(ctx.json(dynamixAddresses))),
    rest.get(USER_ATTRIBUTES, (req, res, ctx) => res(ctx.json(userAttributes))),
    rest.get(COMMODITY_CODES, (req, res, ctx) => res(ctx.json(commodities))),
    rest.get(GET_PROCESSING_STATEMENT, (req, res, ctx) => res(ctx.json(processingStatement))),
    rest.get(
      "https://your-account.cpdev.cui.defra.gov.uk/idphub/b2c/b2c_1a_cui_cpdev_signupsignin/.well-known/openid-configuration",
      (req, res, ctx) => res(ctx.status(204))
    ),
    rest.post(mockApprovedFoodEstablishmentsTokenUrl, (req, res, ctx) => res(ctx.json(token))),
    rest.get(mockApprovedFoodEstablishmentsSearchUrl, (req, res, ctx) =>
      res(ctx.json({ content: [], total: 0, limit: 25, offset: 0 }))
    ),
  ].forEach((mock) => server.instance?.use(mock));

export default setupDefaultMocks;
