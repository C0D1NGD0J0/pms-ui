import {
  calculateLeaseDuration,
  generateLegendColors,
  formatRent,
} from "@utils/tenantUtils";

describe("tenantUtils", () => {
  describe("calculateLeaseDuration", () => {
    it("should calculate duration in months correctly", () => {
      // T00:00:00 suffix forces local-time parsing (TZ-safe)
      expect(
        calculateLeaseDuration("2025-01-01T00:00:00", "2025-12-31T00:00:00")
      ).toBe(11);
      expect(
        calculateLeaseDuration("2025-01-01T00:00:00", "2027-01-01T00:00:00")
      ).toBe(24);
    });

    it("should handle Date objects", () => {
      const start = new Date(2025, 2, 1); // March 1
      const end = new Date(2025, 8, 1); // Sept 1

      expect(calculateLeaseDuration(start, end)).toBe(6);
    });

    it("should return 0 when either date is missing", () => {
      expect(calculateLeaseDuration(undefined, "2025-12-31T00:00:00")).toBe(0);
      expect(calculateLeaseDuration("2025-01-01T00:00:00", undefined)).toBe(0);
    });

    it("should count calendar month boundaries, not full months", () => {
      expect(
        calculateLeaseDuration("2025-06-01T00:00:00", "2025-06-30T00:00:00")
      ).toBe(0);
      expect(
        calculateLeaseDuration("2025-01-25T00:00:00", "2025-02-10T00:00:00")
      ).toBe(1);
      expect(
        calculateLeaseDuration("2025-01-31T00:00:00", "2025-02-01T00:00:00")
      ).toBe(1);
    });

    it("should calculate negative duration for past dates", () => {
      expect(
        calculateLeaseDuration("2025-06-01T00:00:00", "2025-01-01T00:00:00")
      ).toBe(-5);
    });
  });

  describe("formatRent", () => {
    it("should convert cents to dollars and format as USD currency", () => {
      expect(formatRent(150000)).toBe("$1,500.00");
      expect(formatRent(100000000)).toBe("$1,000,000.00");
      expect(formatRent(99)).toBe("$0.99");
      expect(formatRent(1)).toBe("$0.01");
    });

    it("should return 'N/A' for undefined or 0", () => {
      expect(formatRent(undefined)).toBe("N/A");
      expect(formatRent(0)).toBe("N/A");
    });

    it("should handle negative amounts in cents", () => {
      expect(formatRent(-50000)).toBe("-$500.00");
    });
  });

  describe("generateLegendColors", () => {
    it("should return empty array for 0 length", () => {
      expect(generateLegendColors(0)).toEqual([]);
    });

    it("should distribute hues evenly in HSL format", () => {
      const colors = generateLegendColors(12);

      const hues = colors.map((color) => {
        expect(color).toMatch(/^hsl\(\d+, \d+%, \d+%\)$/);
        const match = color.match(/hsl\((\d+),/);
        return match ? parseInt(match[1]) : 0;
      });

      expect(hues).toEqual(hues.map((_, i) => i * 30));
    });

    it("should vary saturation and lightness", () => {
      const colors = generateLegendColors(6);

      const saturations = colors.map((color) => {
        const match = color.match(/hsl\(\d+, (\d+)%,/);
        return match ? parseInt(match[1]) : 0;
      });

      const lightnesses = colors.map((color) => {
        const match = color.match(/hsl\(\d+, \d+%, (\d+)%\)/);
        return match ? parseInt(match[1]) : 0;
      });

      expect(new Set(saturations).size).toBeGreaterThan(1);
      expect(new Set(lightnesses).size).toBeGreaterThan(1);
    });
  });
});
