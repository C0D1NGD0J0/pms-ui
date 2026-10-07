/**
 * ColorToken — H/S/L components for a single color.
 * Stored as separate values so JavaScript can set them as individual
 * CSS custom properties (--color-name-h, --color-name-s, --color-name-l).
 */
export interface ColorToken {
  h: number;
  s: string;
  l: string;
}

/**
 * BrandIdentity — per-tenant identity branding (logo, name, favicon).
 */
export interface BrandIdentity {
  appName: string;
  logoUrl: string | null;
  logoIconUrl: string | null;
  faviconUrl: string | null;
  appleTouchIconUrl: string | null;
  primaryHex: string | null;
}

/**
 * BrandColors — the only colors a white-label tenant can override.
 * Everything else (surfaces, text, status colors, dark mode) comes from SCSS.
 */
export interface BrandColors {
  primary: ColorToken;
  secondary?: ColorToken;
}

/**
 * BrandConfig — what an enterprise (whiteLabelling) tenant can customise.
 *
 * Data flow:
 *   S3 branding/{cuid}.json → GET /api/v1/branding/:cuid → loadBrand()
 *   → applyBrandToCss() writes brand tokens inline on <html>
 *   → SCSS reads them via themeColor("brand" | "brand-ink" | "brand-deep")
 *
 * Defaults live in SCSS (_variables.scss); non-enterprise tenants never load a brand.
 */
export interface BrandConfig {
  identity: BrandIdentity;
  colors: BrandColors;
}
