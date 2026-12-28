import {
  formatCompactCurrency,
  CURRENCY_DICTIONARY,
  centsToDollarAmount,
  getCurrencyInfo,
  dollarsToCents,
  formatCurrency,
} from "@utils/currencyMapper";

describe("currencyMapper", () => {
  describe("getCurrencyInfo", () => {
    it("should return correct currency info for valid code", () => {
      expect(getCurrencyInfo("EUR")).toEqual(CURRENCY_DICTIONARY.EUR);
      expect(getCurrencyInfo("GBP")).toEqual(CURRENCY_DICTIONARY.GBP);
      expect(getCurrencyInfo("NGN")).toEqual(CURRENCY_DICTIONARY.NGN);
      expect(getCurrencyInfo("CAD")).toEqual(CURRENCY_DICTIONARY.CAD);
    });

    it("finds a lowercase code, as Stripe sends it", () => {
      expect(getCurrencyInfo("cad")).toEqual(CURRENCY_DICTIONARY.CAD);
      expect(formatCurrency(6999, "cad")).toBe("C$69.99");
    });

    it("should return fallback object for invalid currency code", () => {
      const result = getCurrencyInfo("INVALID");
      expect(result).toEqual({
        name: "currency",
        symbol: "INVALID",
        icon: "bx-money",
      });
    });
  });

  describe("formatCurrency", () => {
    describe("with USD (default)", () => {
      it("should format cents to dollars", () => {
        expect(formatCurrency(250000)).toBe("$2,500.00");
        expect(formatCurrency(100000)).toBe("$1,000.00");
        expect(formatCurrency(50)).toBe("$0.50");
      });

      it("should handle zero", () => {
        expect(formatCurrency(0)).toBe("$0.00");
      });

      it("should handle string input", () => {
        expect(formatCurrency("250000")).toBe("$2,500.00");
      });

      it("should return empty string for invalid input", () => {
        expect(formatCurrency("invalid")).toBe("");
        expect(formatCurrency("abc123")).toBe("");
      });
    });

    describe("with EUR", () => {
      it("should format with Euro symbol", () => {
        expect(formatCurrency(250000, "EUR")).toBe("€2,500.00");
        expect(formatCurrency(100000, "EUR")).toBe("€1,000.00");
      });
    });

    describe("with invalid currency code", () => {
      it("should use the currency code as symbol", () => {
        expect(formatCurrency(250000, "INVALID")).toBe("INVALID2,500.00");
      });
    });

    describe("decimal precision", () => {
      it("should always show 2 decimal places", () => {
        expect(formatCurrency(100)).toBe("$1.00");
        expect(formatCurrency(150)).toBe("$1.50");
        expect(formatCurrency(125)).toBe("$1.25");
      });
    });

    describe("thousand separators", () => {
      it("should add commas for thousands", () => {
        expect(formatCurrency(1000000)).toBe("$10,000.00");
        expect(formatCurrency(123456789)).toBe("$1,234,567.89");
      });
    });

    describe("negative amounts", () => {
      it("puts the minus sign before the currency symbol", () => {
        expect(formatCurrency(-250000)).toBe("-$2,500.00");
        expect(formatCurrency(-100000, "EUR")).toBe("-€1,000.00");
      });
    });
  });

  describe("dollarsToCents", () => {
    it("converts typed dollar amounts to integer cents", () => {
      expect(dollarsToCents("12.50")).toBe(1250);
      expect(dollarsToCents(19.99)).toBe(1999);
      expect(dollarsToCents(3500)).toBe(350000);
    });

    it("rounds half-cent inputs up like the API (no float error)", () => {
      // Math.round(1.005 * 100) gives 100 because 1.005 * 100 = 100.49999…
      expect(dollarsToCents(1.005)).toBe(101);
      expect(dollarsToCents("1.255")).toBe(126);
    });

    it("returns 0 for empty or unparseable input", () => {
      expect(dollarsToCents("")).toBe(0);
      expect(dollarsToCents("abc")).toBe(0);
    });
  });

  describe("centsToDollarAmount", () => {
    it("converts cents to a dollar number for form fields", () => {
      expect(centsToDollarAmount(180050)).toBe(1800.5);
      expect(centsToDollarAmount(0)).toBe(0);
    });
  });

  describe("formatCompactCurrency", () => {
    it("shortens amounts for chart axes, keeping the currency symbol", () => {
      expect(formatCompactCurrency(2000000, "CAD")).toBe("C$20K");
      expect(formatCompactCurrency(150000000, "NGN")).toBe("₦1.5M");
      expect(formatCompactCurrency(50000, "USD")).toBe("$500");
      expect(formatCompactCurrency(-250000, "USD")).toBe("-$2.5K");
    });
  });
});
