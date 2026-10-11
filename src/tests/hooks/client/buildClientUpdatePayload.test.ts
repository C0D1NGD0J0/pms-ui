import { IClient } from "@interfaces/client.interface";
import { buildClientUpdatePayload } from "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/useClientForm";

jest.mock("@services/client", () => ({ clientService: {} }));
jest.mock("@hooks/useCurrentUser", () => ({ useCurrentUser: jest.fn() }));
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: jest.fn(),
}));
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
    vendorPayoutMode: "express",
    requireDepositRefundApproval: false,
    notificationPreferences: { email: true, sms: false, inApp: true },
  },
  dataProcessingConsent: true,
} as unknown as IClient;

const fullFormValues = () => ({
  displayName: "Acme Renamed",
  dataProcessingConsent: true,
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

    const payload = buildClientUpdatePayload(
      values as any,
      clientData,
      true,
      true
    );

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
      false,
      true
    );

    expect(payload.companyProfile).not.toHaveProperty("legalEntityName");
    expect(payload.companyProfile).not.toHaveProperty("registrationNumber");
    expect(payload.companyProfile).not.toHaveProperty("companyAddress");
    expect(payload.settings).not.toHaveProperty("defaultCurrency");
  });

  it("keeps edited locked fields when no payment processor exists", () => {
    const values = fullFormValues();
    values.companyProfile.registrationNumber = "REG-999";

    const payload = buildClientUpdatePayload(
      values as any,
      clientData,
      false,
      true
    );

    expect(payload.companyProfile?.registrationNumber).toBe("REG-999");
    expect(payload.companyProfile).not.toHaveProperty("legalEntityName");
  });

  it("does not mutate the form values", () => {
    const values = fullFormValues();

    buildClientUpdatePayload(values as any, clientData, true, true);

    expect(values.companyProfile.legalEntityName).toBe("Acme Holdings Inc");
    expect(values.settings.defaultCurrency).toBe("CAD");
  });

  describe("caller without client:update (admin)", () => {
    it("omits every super-admin-only field, even when edited", () => {
      const values = fullFormValues();
      values.companyProfile.legalEntityName = "Changed Inc";
      values.companyProfile.registrationNumber = "REG-999";
      values.companyProfile.companyAddress = "9 New Road";
      values.settings.defaultCurrency = "USD";

      const payload = buildClientUpdatePayload(
        values as any,
        clientData,
        false,
        false
      );

      expect(payload).not.toHaveProperty("dataProcessingConsent");
      expect(payload.companyProfile).not.toHaveProperty("legalEntityName");
      expect(payload.companyProfile).not.toHaveProperty("registrationNumber");
      expect(payload.companyProfile).not.toHaveProperty("companyAddress");
      expect(payload.settings).not.toHaveProperty("defaultCurrency");
      expect(payload.settings).not.toHaveProperty("vendorPayoutMode");
      expect(payload.settings).not.toHaveProperty(
        "requireDepositRefundApproval"
      );
    });

    it("keeps the admin-editable fields", () => {
      const payload = buildClientUpdatePayload(
        fullFormValues() as any,
        clientData,
        false,
        false
      );

      expect(payload.displayName).toBe("Acme Renamed");
      expect(payload.companyProfile?.tradingName).toBe("New Trading");
      expect(payload.settings?.lang).toBe("fr");
      expect(payload.settings?.timeZone).toBe("America/Toronto");
      expect(payload.settings?.notificationPreferences).toEqual({
        email: true,
        sms: false,
        inApp: true,
      });
    });
  });

  it("keeps super-admin-only settings for a client:update caller", () => {
    const payload = buildClientUpdatePayload(
      fullFormValues() as any,
      clientData,
      true,
      true
    );

    expect(payload.dataProcessingConsent).toBe(true);
    expect(payload.settings).toHaveProperty("vendorPayoutMode", "express");
    expect(payload.settings).toHaveProperty(
      "requireDepositRefundApproval",
      false
    );
  });
});
