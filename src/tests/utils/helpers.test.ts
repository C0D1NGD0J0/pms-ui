import {
  getPaymentProcessorUrls,
  getStatedCountry,
  getApiErrorCode,
  obfuscate,
} from "@utils/helpers";

describe("obfuscate", () => {
  it("should show only the last N characters with bullet prefix", () => {
    expect(obfuscate("acct_1T8NiTPwh03BZHli", 4)).toBe("••••ZHli");
  });

  it("should use exactly 4 bullet characters regardless of input length", () => {
    const result = obfuscate("abcdefghij", 3);
    expect(result).toBe("••••hij");
    expect(result.split("•").length - 1).toBe(4);
  });

  it("should return the value unchanged if it is shorter than or equal to visibleLength", () => {
    expect(obfuscate("abc", 4)).toBe("abc");
    expect(obfuscate("abcd", 4)).toBe("abcd");
  });

  it("should return empty string for empty input", () => {
    expect(obfuscate("", 4)).toBe("");
  });

  it("should work with visibleLength of 1", () => {
    expect(obfuscate("secret", 1)).toBe("••••t");
  });

  it("should work with longer visible length", () => {
    expect(obfuscate("1234567890", 6)).toBe("••••567890");
  });
});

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

  it("should include the cuid in every URL", () => {
    process.env.NEXT_PUBLIC_CLIENT_BASE_URL = "https://app.example.com";
    const cuid = "UNIQUE_CLIENT_ID";
    const urls = getPaymentProcessorUrls(cuid);

    expect(urls.kycReturnUrl).toContain(cuid);
    expect(urls.refreshUrl).toContain(cuid);
    expect(urls.accountUpdateReturnUrl).toContain(cuid);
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
    ["Lekki, Nigeria", "NG"],
    ["Toronto, Ontario, Canada", "CA"],
    ["Nigeria", "NG"],
    ["Ikeja, NG", "NG"],
  ])("reads the country from %s", (location, code) => {
    expect(getStatedCountry(location)?.code).toBe(code);
  });

  it.each(["London", "Lagos", "", "Somewhere, Atlantis"])(
    "returns null when no country is named (%s)",
    (location) => {
      expect(getStatedCountry(location)).toBeNull();
    }
  );
});
