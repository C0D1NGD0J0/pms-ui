import { buildClientUpdatePayload } from "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/useClientForm";

jest.mock("@services/client", () => ({ clientService: {} }));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

const savedValues = () =>
  ({
    displayName: "Acme",
    dataProcessingConsent: true,
    companyProfile: {
      legalEntityName: "Acme Holdings Inc",
      registrationNumber: "REG-123",
      companyAddress: "123 main st",
      tradingName: "Acme",
      contactInfo: { email: "ops@acme.com" },
    },
    settings: {
      timeZone: "America/Toronto",
      lang: "en",
      defaultCurrency: "CAD",
      vendorPayoutMode: "express",
      notificationPreferences: { email: true, sms: false, inApp: true },
    },
  }) as any;

describe("buildClientUpdatePayload", () => {
  it("sends only the edited fields", () => {
    const values = savedValues();
    values.displayName = "Acme Renamed";
    values.companyProfile.tradingName = "New Trading";
    values.settings.notificationPreferences.sms = true;

    expect(buildClientUpdatePayload(savedValues(), values)).toEqual({
      displayName: "Acme Renamed",
      companyProfile: { tradingName: "New Trading" },
      settings: { notificationPreferences: { sms: true } },
    });
  });

  it("never sends untouched locked or super-admin-only fields", () => {
    const values = savedValues();
    values.settings.lang = "fr";

    const payload = buildClientUpdatePayload(savedValues(), values);

    expect(payload).toEqual({ settings: { lang: "fr" } });
  });

  it("returns an empty payload when nothing changed", () => {
    expect(buildClientUpdatePayload(savedValues(), savedValues())).toEqual({});
  });
});
