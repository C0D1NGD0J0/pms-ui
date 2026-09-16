import type { BrandConfig } from "@theme/brand";
import defaultBrand from "@theme/brand.default.json";
import {
  brandToAntdTokens,
  applyBrandToHead,
  applyBrandToCss,
  loadBrand,
} from "@theme/brand";

// Mock fetch for loadBrand tests
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe("brand utilities", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockReset();
  });

  describe("loadBrand", () => {
    it("returns default brand when no cuid is provided", async () => {
      const result = await loadBrand();

      expect(result).toEqual(defaultBrand);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("returns default brand when cuid is undefined", async () => {
      const result = await loadBrand(undefined);

      expect(result).toEqual(defaultBrand);
    });

    it("fetches tenant brand from API", async () => {
      const mergedBrand = {
        ...defaultBrand,
        identity: { ...defaultBrand.identity, appName: "AcmeProp" },
        colors: {
          ...defaultBrand.colors,
          primary: { h: 200, s: "50%", l: "30%" },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mergedBrand,
      });

      const result = await loadBrand("TEST_CUID");

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/v1/branding/TEST_CUID")
      );
      expect(result.identity.appName).toBe("AcmeProp");
      expect(result.identity.logoUrl).toBeNull();
      expect(result.colors.secondary).toEqual(defaultBrand.colors.secondary);
      expect(result.radius).toEqual(defaultBrand.radius);
    });

    it("returns default brand when fetch fails", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      const result = await loadBrand("BAD_CUID");

      expect(result).toEqual(defaultBrand);
    });

    it("returns default brand when response is not ok", async () => {
      mockFetch.mockResolvedValueOnce({ ok: false });

      const result = await loadBrand("MISSING_CUID");

      expect(result).toEqual(defaultBrand);
    });

    it("handles API response with only color overrides", async () => {
      const mergedBrand = {
        ...defaultBrand,
        colors: {
          ...defaultBrand.colors,
          primary: { h: 10, s: "80%", l: "50%" },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mergedBrand,
      });

      const result = await loadBrand("COLORS_ONLY");

      // Identity should be defaults (API returns merged config)
      expect(result.identity.appName).toBe("PropertyDesk");
      // Colors should be overridden
      expect(result.colors.primary).toEqual({
        h: 10,
        s: "80%",
        l: "50%",
      });
    });
  });

  describe("applyBrandToCss", () => {
    let mockSetProperty: jest.Mock;

    beforeEach(() => {
      mockSetProperty = jest.fn();
      Object.defineProperty(document, "documentElement", {
        value: { style: { setProperty: mockSetProperty } },
        writable: true,
      });
    });

    it("sets color CSS custom properties", () => {
      const brand = defaultBrand as BrandConfig;
      applyBrandToCss(brand);

      // Verify a few color properties
      expect(mockSetProperty).toHaveBeenCalledWith("--color-primary-h", "194");
      expect(mockSetProperty).toHaveBeenCalledWith("--color-primary-s", "66%");
      expect(mockSetProperty).toHaveBeenCalledWith("--color-primary-l", "24%");
    });

    it("sets radius CSS custom properties", () => {
      const brand = defaultBrand as BrandConfig;
      applyBrandToCss(brand);

      expect(mockSetProperty).toHaveBeenCalledWith("--radius-base", "0.5rem");
      expect(mockSetProperty).toHaveBeenCalledWith("--radius-sm", "0.2rem");
    });

    it("sets typography CSS custom properties", () => {
      const brand = defaultBrand as BrandConfig;
      applyBrandToCss(brand);

      expect(mockSetProperty).toHaveBeenCalledWith(
        "--font-primary",
        '"Roboto", sans-serif'
      );
      expect(mockSetProperty).toHaveBeenCalledWith("--fs-base", "1.4rem");
      expect(mockSetProperty).toHaveBeenCalledWith("--fw-bold", "600");
    });

    it("sets motion CSS custom properties", () => {
      const brand = defaultBrand as BrandConfig;
      applyBrandToCss(brand);

      expect(mockSetProperty).toHaveBeenCalledWith(
        "--motion-page-duration",
        "0.8s"
      );
      expect(mockSetProperty).toHaveBeenCalledWith("--motion-btn-lift", "-2px");
    });
  });

  describe("applyBrandToHead", () => {
    beforeEach(() => {
      // Reset head
      document.head.innerHTML = "";
    });

    it("does nothing when faviconUrl is null", () => {
      const brand = defaultBrand as BrandConfig;
      applyBrandToHead(brand);

      expect(
        document.querySelector('link[rel="icon"]')
      ).not.toBeInTheDocument();
    });

    it("sets favicon when faviconUrl is provided", () => {
      const brand: BrandConfig = {
        ...(defaultBrand as BrandConfig),
        identity: {
          ...defaultBrand.identity,
          faviconUrl: "https://cdn.acme.com/favicon.ico",
        },
      };

      applyBrandToHead(brand);

      const link = document.querySelector('link[rel="icon"]');
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "https://cdn.acme.com/favicon.ico");
    });

    it("sets apple touch icon when provided", () => {
      const brand: BrandConfig = {
        ...(defaultBrand as BrandConfig),
        identity: {
          ...defaultBrand.identity,
          appleTouchIconUrl: "https://cdn.acme.com/apple-icon.png",
        },
      };

      applyBrandToHead(brand);

      const link = document.querySelector('link[rel="apple-touch-icon"]');
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute(
        "href",
        "https://cdn.acme.com/apple-icon.png"
      );
    });

    it("sets manifest link when cuid is provided", () => {
      const brand = defaultBrand as BrandConfig;
      applyBrandToHead(brand, "ACME_CUID");

      const link = document.querySelector('link[rel="manifest"]');
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/api/manifest/ACME_CUID");
    });

    it("does not set manifest when no cuid", () => {
      const brand = defaultBrand as BrandConfig;
      applyBrandToHead(brand);

      expect(
        document.querySelector('link[rel="manifest"]')
      ).not.toBeInTheDocument();
    });

    it("updates document title for non-default app name", () => {
      const brand: BrandConfig = {
        ...(defaultBrand as BrandConfig),
        identity: {
          ...defaultBrand.identity,
          appName: "AcmeProp",
        },
      };

      applyBrandToHead(brand);

      expect(document.title).toBe("AcmeProp — Property Management");
    });

    it("does not update title for default PropertyDesk name", () => {
      const originalTitle = document.title;
      const brand = defaultBrand as BrandConfig;
      applyBrandToHead(brand);

      expect(document.title).toBe(originalTitle);
    });
  });

  describe("brandToAntdTokens", () => {
    it("converts brand config to Ant Design tokens", () => {
      const brand = defaultBrand as BrandConfig;
      const tokens = brandToAntdTokens(brand);

      expect(tokens.colorPrimary).toMatch(/^#[0-9a-f]{6}$/);
      expect(tokens.borderRadius).toBeGreaterThan(0);
      expect(tokens.fontSize).toBeGreaterThan(0);
      expect(tokens.fontFamily).toContain("Roboto");
    });

    it("returns valid hex colors", () => {
      const brand = defaultBrand as BrandConfig;
      const tokens = brandToAntdTokens(brand);

      const hexRegex = /^#[0-9a-f]{6}$/;
      expect(tokens.colorPrimary).toMatch(hexRegex);
      expect(tokens.colorSuccess).toMatch(hexRegex);
      expect(tokens.colorWarning).toMatch(hexRegex);
      expect(tokens.colorError).toMatch(hexRegex);
      expect(tokens.colorLink).toMatch(hexRegex);
    });
  });
});
