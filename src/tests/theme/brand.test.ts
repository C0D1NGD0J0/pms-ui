import type { BrandConfig } from "@theme/brand";
import {
  brandToAntdTokens,
  clearBrandFromCss,
  applyBrandToHead,
  applyBrandToCss,
  DEFAULT_BRAND,
  loadBrand,
} from "@theme/brand";

// Mock fetch for loadBrand tests
const mockFetch = jest.fn();
global.fetch = mockFetch;

// The backend returns its full merged config (all colors, radius, typography…)
const backendPayload = (overrides: Record<string, unknown> = {}) => ({
  identity: { ...DEFAULT_BRAND.identity },
  colors: {
    primary: { h: 194, s: "66%", l: "24%" },
    secondary: { h: 39, s: "73%", l: "49%" },
    white: { h: 0, s: "0%", l: "100%" },
    "card-bg": { h: 0, s: "0%", l: "100%" },
  },
  radius: { base: "0.5rem" },
  typography: { fsBase: "1.4rem" },
  motion: { pageDuration: "0.8s" },
  ...overrides,
});

const tenantBrand = (primary = { h: 10, s: "80%", l: "40%" }): BrandConfig => ({
  identity: { ...DEFAULT_BRAND.identity },
  colors: { primary },
});

const inlineVar = (name: string) =>
  document.documentElement.style.getPropertyValue(name);

describe("brand utilities", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockReset();
  });

  describe("loadBrand", () => {
    it("returns the default brand when no cuid is provided", async () => {
      const result = await loadBrand();

      expect(result).toEqual(DEFAULT_BRAND);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("fetches the tenant brand and keeps only identity + brand colors", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () =>
          backendPayload({
            identity: { ...DEFAULT_BRAND.identity, appName: "AcmeProp" },
            colors: {
              ...backendPayload().colors,
              primary: { h: 200, s: "50%", l: "30%" },
            },
          }),
      });

      const result = await loadBrand("TEST_CUID");

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/v1/branding/TEST_CUID")
      );
      expect(result.identity.appName).toBe("AcmeProp");
      expect(result.colors).toEqual({
        primary: { h: 200, s: "50%", l: "30%" },
        secondary: { h: 39, s: "73%", l: "49%" },
      });
      expect(result).not.toHaveProperty("radius");
      expect(result).not.toHaveProperty("typography");
    });

    it("falls back to the default primary when the payload's primary is malformed", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ colors: { primary: "#ff0000" } }),
      });

      const result = await loadBrand("MALFORMED_CUID");

      expect(result.colors.primary).toEqual(DEFAULT_BRAND.colors.primary);
      expect(result.colors.secondary).toBeUndefined();
    });

    it("returns the default brand when fetch fails", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      expect(await loadBrand("BAD_CUID")).toEqual(DEFAULT_BRAND);
    });

    it("returns the default brand when the response is not ok", async () => {
      mockFetch.mockResolvedValueOnce({ ok: false });

      expect(await loadBrand("MISSING_CUID")).toEqual(DEFAULT_BRAND);
    });

    it("caches a loaded brand per cuid", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => backendPayload(),
      });

      await loadBrand("CACHED_CUID");
      await loadBrand("CACHED_CUID");

      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
  });

  describe("applyBrandToCss / clearBrandFromCss", () => {
    afterEach(() => {
      document.documentElement.removeAttribute("style");
    });

    it("writes the tenant primary to primary, brand and brand-ink tokens", () => {
      applyBrandToCss(tenantBrand());

      for (const name of ["primary", "brand", "brand-ink"]) {
        expect(inlineVar(`--color-${name}-h`)).toBe("10");
        expect(inlineVar(`--color-${name}-s`)).toBe("80%");
        expect(inlineVar(`--color-${name}-l`)).toBe("40%");
      }
    });

    it("derives a darker brand-deep for the button gradient", () => {
      applyBrandToCss(tenantBrand());

      expect(inlineVar("--color-brand-deep-h")).toBe("10");
      expect(inlineVar("--color-brand-deep-l")).toBe("33%");
    });

    it("writes secondary only when the tenant provides one", () => {
      applyBrandToCss(tenantBrand());
      expect(inlineVar("--color-secondary-h")).toBe("");

      applyBrandToCss({
        ...tenantBrand(),
        colors: {
          primary: { h: 10, s: "80%", l: "40%" },
          secondary: { h: 50, s: "90%", l: "55%" },
        },
      });
      expect(inlineVar("--color-secondary-h")).toBe("50");
    });

    it("never writes structural tokens, radius, typography or motion", () => {
      applyBrandToCss(tenantBrand());

      expect(inlineVar("--color-white-h")).toBe("");
      expect(inlineVar("--color-card-bg-h")).toBe("");
      expect(inlineVar("--radius-base")).toBe("");
      expect(inlineVar("--fs-base")).toBe("");
      expect(inlineVar("--motion-page-duration")).toBe("");
    });

    it("clears every brand override", () => {
      applyBrandToCss({
        ...tenantBrand(),
        colors: {
          primary: { h: 10, s: "80%", l: "40%" },
          secondary: { h: 50, s: "90%", l: "55%" },
        },
      });

      clearBrandFromCss();

      for (const name of [
        "primary",
        "brand",
        "brand-ink",
        "brand-deep",
        "secondary",
      ]) {
        expect(inlineVar(`--color-${name}-h`)).toBe("");
      }
    });
  });

  describe("applyBrandToHead", () => {
    beforeEach(() => {
      document.head.innerHTML = "";
    });

    it("does nothing when faviconUrl is null", () => {
      applyBrandToHead(DEFAULT_BRAND);

      expect(
        document.querySelector('link[rel="icon"]')
      ).not.toBeInTheDocument();
    });

    it("sets favicon when faviconUrl is provided", () => {
      applyBrandToHead({
        ...DEFAULT_BRAND,
        identity: {
          ...DEFAULT_BRAND.identity,
          faviconUrl: "https://cdn.acme.com/favicon.ico",
        },
      });

      expect(document.querySelector('link[rel="icon"]')).toHaveAttribute(
        "href",
        "https://cdn.acme.com/favicon.ico"
      );
    });

    it("sets apple touch icon when provided", () => {
      applyBrandToHead({
        ...DEFAULT_BRAND,
        identity: {
          ...DEFAULT_BRAND.identity,
          appleTouchIconUrl: "https://cdn.acme.com/apple-icon.png",
        },
      });

      expect(
        document.querySelector('link[rel="apple-touch-icon"]')
      ).toHaveAttribute("href", "https://cdn.acme.com/apple-icon.png");
    });

    it("sets manifest link when cuid is provided", () => {
      applyBrandToHead(DEFAULT_BRAND, "ACME_CUID");

      expect(document.querySelector('link[rel="manifest"]')).toHaveAttribute(
        "href",
        "/api/manifest/ACME_CUID"
      );
    });

    it("does not set manifest when no cuid", () => {
      applyBrandToHead(DEFAULT_BRAND);

      expect(
        document.querySelector('link[rel="manifest"]')
      ).not.toBeInTheDocument();
    });

    it("updates document title for non-default app name", () => {
      applyBrandToHead({
        ...DEFAULT_BRAND,
        identity: { ...DEFAULT_BRAND.identity, appName: "AcmeProp" },
      });

      expect(document.title).toBe("AcmeProp — Property Management");
    });

    it("does not update title for default PropertyDesk name", () => {
      const originalTitle = document.title;
      applyBrandToHead(DEFAULT_BRAND);

      expect(document.title).toBe(originalTitle);
    });
  });

  describe("brandToAntdTokens", () => {
    const hexRegex = /^#[0-9a-f]{6}$/;

    it("returns valid hex colors and the fixed base tokens", () => {
      const tokens = brandToAntdTokens(DEFAULT_BRAND);

      expect(tokens.colorPrimary).toMatch(hexRegex);
      expect(tokens.colorSuccess).toMatch(hexRegex);
      expect(tokens.colorWarning).toMatch(hexRegex);
      expect(tokens.colorError).toMatch(hexRegex);
      expect(tokens.colorLink).toMatch(hexRegex);
      expect(tokens.borderRadius).toBe(5);
      expect(tokens.fontSize).toBe(14);
      expect(tokens.fontFamily).toContain("Roboto");
    });

    it("uses the tenant primary as-is in light mode", () => {
      // hsl(10, 80%, 40%)
      expect(brandToAntdTokens(tenantBrand(), "light").colorPrimary).toBe(
        "#b83014"
      );
    });

    it("lightens a dark brand primary in dark mode and links follow it", () => {
      const light = brandToAntdTokens(tenantBrand(), "light");
      const dark = brandToAntdTokens(tenantBrand(), "dark");

      expect(dark.colorPrimary).not.toBe(light.colorPrimary);
      expect(dark.colorLink).toBe(dark.colorPrimary);
    });

    it("keeps an already-light brand primary unchanged in dark mode", () => {
      const lightBrand = tenantBrand({ h: 50, s: "90%", l: "70%" });

      expect(brandToAntdTokens(lightBrand, "dark").colorPrimary).toBe(
        brandToAntdTokens(lightBrand, "light").colorPrimary
      );
    });
  });
});
