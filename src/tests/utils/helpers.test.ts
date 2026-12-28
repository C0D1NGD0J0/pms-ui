import {
  getPaymentProcessorUrls,
  validatePhoneNumber,
  getStatedCountry,
  getApiErrorCode,
  salesEmailHref,
} from "@utils/helpers";

describe("getPaymentProcessorUrls", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("should build correct URLs using NEXT_PUBLIC_CLIENT_BASE_URL", () => {
    process.env.NEXT_PUBLIC_CLIENT_BASE_URL = "https://app.example.com";
    const urls = getPaymentProcessorUrls("CUID123");

    expect(urls.kycReturnUrl).toBe(
      "https://app.example.com/client/CUID123/account_settings/payment/success"
    );
    expect(urls.refreshUrl).toBe(
      "https://app.example.com/client/CUID123/account_settings/payment/refresh"
    );
    expect(urls.accountUpdateReturnUrl).toBe(
      "https://app.example.com/client/CUID123/account_settings?activeTab=payment"
    );
  });

  it("should fall back to empty string prefix when env var is not set", () => {
    delete process.env.NEXT_PUBLIC_CLIENT_BASE_URL;
    const urls = getPaymentProcessorUrls("CUID123");

    expect(urls.kycReturnUrl).toBe(
      "/client/CUID123/account_settings/payment/success"
    );
    expect(urls.refreshUrl).toBe(
      "/client/CUID123/account_settings/payment/refresh"
    );
    expect(urls.accountUpdateReturnUrl).toBe(
      "/client/CUID123/account_settings?activeTab=payment"
    );
  });
});

describe("getApiErrorCode", () => {
  it("returns the code from the API error body", () => {
    expect(
      getApiErrorCode({ response: { data: { code: "AMOUNT_MISMATCH" } } })
    ).toBe("AMOUNT_MISMATCH");
  });

  it("ignores codes nested in errorInfo (those are field errors)", () => {
    expect(
      getApiErrorCode({
        response: { data: { errorInfo: { code: ["DEBIT_IN_PROGRESS"] } } },
      })
    ).toBe(undefined);
  });

  it("returns undefined when there is no code", () => {
    expect(getApiErrorCode({ response: { data: { message: "x" } } })).toBe(
      undefined
    );
    expect(getApiErrorCode({ response: { data: { code: "" } } })).toBe(
      undefined
    );
    expect(getApiErrorCode(new Error("network"))).toBe(undefined);
    expect(getApiErrorCode(undefined)).toBe(undefined);
  });
});

describe("getStatedCountry", () => {
  it.each([
    ["Lagos, Lagos, Nigeria", "NG"],
    ["Toronto, Ontario, Canada", "CA"],
    ["Ikeja, NG", "NG"],
  ])("reads the country from %s", (location, code) => {
    expect(getStatedCountry(location)?.code).toBe(code);
  });

  it.each(["Lagos", "Somewhere, Atlantis"])(
    "returns null when no country is named (%s)",
    (location) => {
      expect(getStatedCountry(location)).toBeNull();
    }
  );
});

describe("validatePhoneNumber", () => {
  it.each(["+14165551234", "+1 (416) 555-1234", "+234 803 123 4567"])(
    "accepts %s",
    (phoneNumber) => {
      expect(validatePhoneNumber(phoneNumber)).toBe(true);
    }
  );

  it.each(["4165551234", "08031234567", "002348031234567", "+12345", "abc"])(
    "rejects %s, since the API needs the international prefix",
    (phoneNumber) => {
      expect(validatePhoneNumber(phoneNumber)).toBe(false);
    }
  );
});

describe("salesEmailHref", () => {
  it("builds a mailto link to sales with an encoded subject", () => {
    expect(salesEmailHref("Upgrading for Reports & more")).toBe(
      "mailto:support@propertydesk.com?subject=Upgrading%20for%20Reports%20%26%20more"
    );
  });
});
