import { IClient } from "@interfaces/client.interface";
import { buildClientUpdatePayload } from "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/useClientForm";

jest.mock("@services/client", () => ({ clientService: {} }));
jest.mock("@hooks/useCurrentUser", () => ({ useCurrentUser: jest.fn() }));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

const clientData = {
  displayName: "Acme",
  companyProfile: {
    legalEntityName: "Acme Holdings Inc",
    registrationNumber: "REG-123",
    companyAddress: "123 main st",
    tradingName: "Acme",
    contactInfo: {},
  },
  settings: {
    timeZone: "America/Toronto",
    lang: "en",
    defaultCurrency: "CAD",
    notificationPreferences: { email: true, sms: false, inApp: true },
  },
} as unknown as IClient;

const fullFormValues = () => ({
  displayName: "Acme Renamed",
  companyProfile: {
    ...clientData.companyProfile,
    companyAddress: "123 main st",
    tradingName: "New Trading",
  },
  settings: { ...clientData.settings, defaultCurrency: "CAD", lang: "fr" },
});

describe("buildClientUpdatePayload", () => {
  it("omits every locked field when a payment processor exists", () => {
    const values = fullFormValues();
    values.companyProfile.legalEntityName = "Changed Inc";

    const payload = buildClientUpdatePayload(values as any, clientData, true);

    expect(payload.companyProfile).not.toHaveProperty("legalEntityName");
    expect(payload.companyProfile).not.toHaveProperty("registrationNumber");
    expect(payload.companyProfile).not.toHaveProperty("companyAddress");
    expect(payload.settings).not.toHaveProperty("defaultCurrency");
    expect(payload.companyProfile?.tradingName).toBe("New Trading");
    expect(payload.settings?.lang).toBe("fr");
    expect(payload.displayName).toBe("Acme Renamed");
  });

  it("omits unchanged locked fields when processor status is unknown", () => {
    const payload = buildClientUpdatePayload(
      fullFormValues() as any,
      clientData,
      false
    );

    expect(payload.companyProfile).not.toHaveProperty("legalEntityName");
    expect(payload.companyProfile).not.toHaveProperty("registrationNumber");
    expect(payload.companyProfile).not.toHaveProperty("companyAddress");
    expect(payload.settings).not.toHaveProperty("defaultCurrency");
  });

  it("keeps edited locked fields when no payment processor exists", () => {
    const values = fullFormValues();
    values.companyProfile.registrationNumber = "REG-999";

    const payload = buildClientUpdatePayload(values as any, clientData, false);

    expect(payload.companyProfile?.registrationNumber).toBe("REG-999");
    expect(payload.companyProfile).not.toHaveProperty("legalEntityName");
  });

  it("does not mutate the form values", () => {
    const values = fullFormValues();

    buildClientUpdatePayload(values as any, clientData, true);

    expect(values.companyProfile.legalEntityName).toBe("Acme Holdings Inc");
    expect(values.settings.defaultCurrency).toBe("CAD");
  });
});
