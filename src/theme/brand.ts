import defaultBrand from "./brand.default.json";

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * ColorToken — H/S/L components for a single color.
 * Stored as separate values so JavaScript can set them as individual
 * CSS custom properties (--color-name-h, --color-name-s, --color-name-l).
 */
export interface ColorToken {
  /** Hue angle (0–360) */
  h: number;
  /** Saturation percentage, e.g. "66%" */
  s: string;
  /** Lightness percentage, e.g. "24%" */
  l: string;
}

/**
 * BrandConfig — the full design token set for a tenant brand.
 *
 * Namespaced into three sections:
 *   colors     — HSL triplets, one per CSS custom property group (--color-*-h/s/l)
 *   radius     — border-radius scale (--radius-sm … --radius-xl)
 *   typography — fonts, sizes, weights, and base text settings
 *
 * A tenant JSON file only needs to supply the keys they want to override;
 * missing sections and keys fall back to brand.default.json values.
 * Tenant files live in public/brands/{cuid}.json (Next.js static serving).
 *
 * Data flow:
 *   _variables.scss ($colors/$radius/$typography maps)
 *     → _custom-properties.scss (:root { --color-*, --radius-*, ... })
 *     → SCSS components (via themeColor() + bridge SCSS vars)
 *     → applyBrandToCss() overwrites :root at runtime per tenant
 *     → brandToAntdTokens() drives Ant Design ConfigProvider
 */
/**
 * MotionToken — timing and distance values for UI animations.
 * Stored as CSS value strings (e.g. "0.45s", "28px", "-2px") so they can be
 * written directly to CSS custom properties without conversion.
 */
export interface MotionToken {
  /** Duration of the page entrance animation, e.g. "0.45s" */
  pageDuration: string;
  /** Slide distance for the page entrance animation, e.g. "28px" */
  pageDistance: string;
  /** Duration of the button hover transition, e.g. "0.15s" */
  btnDuration: string;
  /** Vertical lift on button hover (translateY), e.g. "-2px" */
  btnLift: string;
  /** Duration of the modal entrance animation, e.g. "0.7s" */
  modalDuration: string;
}

/**
 * BrandIdentity — per-tenant identity branding (logo, name, favicon).
 * Stored in the `identity` section of a brand JSON file.
 * Enterprise customers override these via their `brands/{cuid}.json`.
 */
export interface BrandIdentity {
  /** Tenant-facing app name, e.g. "AcmeProp" */
  appName: string;
  /** Full-width logo URL — used in the navbar */
  logoUrl: string | null;
  /** Square icon URL — used in the loading screen and PWA icons */
  logoIconUrl: string | null;
  /** Favicon URL (.ico or .png) */
  faviconUrl: string | null;
  /** Apple touch icon URL (180x180 PNG) */
  appleTouchIconUrl: string | null;
  /** Primary color as #RRGGBB hex — used as PWA theme_color */
  primaryHex: string | null;
}

export interface BrandConfig {
  identity: BrandIdentity;
  colors: {
    primary: ColorToken;
    secondary: ColorToken;
    "blue-ink": ColorToken;
    success: ColorToken;
    danger: ColorToken;
    warning: ColorToken;
    white: ColorToken;
    black: ColorToken;
    grey: ColorToken;
    "dark-grey": ColorToken;
    "light-grey": ColorToken;
    "off-white": ColorToken;
    background: ColorToken;
    "alice-blue": ColorToken;
    "light-gold": ColorToken;
    labels: ColorToken;
    "navbar-bg": ColorToken;
    "sidebar-bg": ColorToken;
    "footer-bg": ColorToken;
    "btn-bg": ColorToken;
    "btn-text": ColorToken;
    "modal-bg": ColorToken;
    "card-bg": ColorToken;
  };
  radius: {
    sm: string;
    md: string;
    base: string;
    lg: string;
    xl: string;
  };
  typography: {
    fontPrimary: string;
    fontSecondary: string;
    fsBase: string;
    fsSm: string;
    fsMd: string;
    fsLg: string;
    fsXlg: string;
    fwNormal: string;
    fwBold: string;
    fwLight: string;
    lineHeight: string;
    letterSpacing: string;
  };
  motion: MotionToken;
}

// ─── Load tenant brand ────────────────────────────────────────────────────────

/**
 * Load a tenant's brand config.
 *
 * Resolution order:
 *   1. /brands/{cuid}.json  — static file served by Next.js from public/brands/
 *   2. brand.default.json   — bundled fallback (matches the SCSS map defaults)
 *
 * Tenant files only need to include the sections/keys they want to override —
 * missing sections are filled from the default at the section level.
 */
const brandCache = new Map<string, BrandConfig>();

export async function loadBrand(cuid?: string): Promise<BrandConfig> {
  const base = defaultBrand as BrandConfig;
  if (!cuid) return base;

  if (brandCache.has(cuid)) return brandCache.get(cuid)!;

  try {
    const res = await fetch(`/brands/${cuid}.json`);
    if (res.ok) {
      const tenant = (await res.json()) as Partial<BrandConfig>;
      const config: BrandConfig = {
        identity: { ...base.identity, ...(tenant.identity ?? {}) },
        colors: { ...base.colors, ...(tenant.colors ?? {}) },
        radius: { ...base.radius, ...(tenant.radius ?? {}) },
        typography: { ...base.typography, ...(tenant.typography ?? {}) },
        motion: { ...base.motion, ...(tenant.motion ?? {}) },
      };
      brandCache.set(cuid, config);
      return config;
    }
  } catch {
    // Network error or JSON parse failure — fall through to default
  }
  return base;
}

// ─── Apply to CSS ─────────────────────────────────────────────────────────────

/**
 * Write a BrandConfig to the document root as CSS custom properties.
 *
 * Colors   → --color-{name}-h / -s / -l  (consumed by themeColor() in SCSS)
 * Radius   → --radius-{sm|md|base|lg|xl} (consumed by $border-radius-* bridge vars)
 * Typography → --font-primary, --fs-base, --fw-bold, etc.
 *
 * Called by ThemeProvider on mount (default brand) and again after auth
 * resolves (tenant brand via useTenantBrand()).
 */
export function applyBrandToCss(config: BrandConfig): void {
  const root = document.documentElement;

  for (const [name, token] of Object.entries(config.colors) as [
    string,
    ColorToken,
  ][]) {
    root.style.setProperty(`--color-${name}-h`, String(token.h));
    root.style.setProperty(`--color-${name}-s`, token.s);
    root.style.setProperty(`--color-${name}-l`, token.l);
  }

  const r = config.radius;
  root.style.setProperty("--radius-sm", r.sm);
  root.style.setProperty("--radius-md", r.md);
  root.style.setProperty("--radius-base", r.base);
  root.style.setProperty("--radius-lg", r.lg);
  root.style.setProperty("--radius-xl", r.xl);

  const t = config.typography;
  root.style.setProperty("--font-primary", t.fontPrimary);
  root.style.setProperty("--font-secondary", t.fontSecondary);
  root.style.setProperty("--fs-base", t.fsBase);
  root.style.setProperty("--fs-sm", t.fsSm);
  root.style.setProperty("--fs-md", t.fsMd);
  root.style.setProperty("--fs-lg", t.fsLg);
  root.style.setProperty("--fs-xlg", t.fsXlg);
  root.style.setProperty("--fw-normal", t.fwNormal);
  root.style.setProperty("--fw-bold", t.fwBold);
  root.style.setProperty("--fw-light", t.fwLight);
  root.style.setProperty("--line-height", t.lineHeight);
  root.style.setProperty("--letter-spacing", t.letterSpacing);

  const m = config.motion;
  root.style.setProperty("--motion-page-duration", m.pageDuration);
  root.style.setProperty("--motion-page-distance", m.pageDistance);
  root.style.setProperty("--motion-btn-duration", m.btnDuration);
  root.style.setProperty("--motion-btn-lift", m.btnLift);
  root.style.setProperty("--motion-modal-duration", m.modalDuration);
}

// ─── Apply to <head> ─────────────────────────────────────────────────────────

/**
 * Dynamically update <head> elements (favicon, apple-touch-icon, manifest, title)
 * based on the tenant's brand identity. Called post-auth alongside applyBrandToCss.
 */
export function applyBrandToHead(config: BrandConfig, cuid?: string): void {
  if (typeof document === "undefined") return;
  const { identity } = config;

  // Favicon
  if (identity.faviconUrl) {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = identity.faviconUrl;
  }

  // Apple touch icon
  if (identity.appleTouchIconUrl) {
    let appleLink = document.querySelector<HTMLLinkElement>(
      'link[rel="apple-touch-icon"]'
    );
    if (!appleLink) {
      appleLink = document.createElement("link");
      appleLink.rel = "apple-touch-icon";
      document.head.appendChild(appleLink);
    }
    appleLink.href = identity.appleTouchIconUrl;
  }

  // PWA manifest
  if (cuid) {
    let manifest = document.querySelector<HTMLLinkElement>(
      'link[rel="manifest"]'
    );
    if (!manifest) {
      manifest = document.createElement("link");
      manifest.rel = "manifest";
      document.head.appendChild(manifest);
    }
    manifest.href = `/api/manifest/${cuid}`;
  }

  // Page title
  if (identity.appName && identity.appName !== "PropertyDesk") {
    document.title = `${identity.appName} — Property Management`;
  }
}

// ─── Ant Design tokens ────────────────────────────────────────────────────────

/**
 * Convert HSL components to a #RRGGBB hex string.
 * Ant Design tokens require hex colors, not CSS custom properties.
 */
function hslToHex(h: number, s: string, l: string): string {
  const sNum = parseFloat(s) / 100;
  const lNum = parseFloat(l) / 100;
  const a = sNum * Math.min(lNum, 1 - lNum);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lNum - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** Convert a rem string (e.g. "0.5rem") to a pixel integer. 1rem = 10px in this project. */
function remToPx(rem: string): number {
  return Math.round(parseFloat(rem) * 10);
}

/**
 * Convert a BrandConfig into Ant Design 5.x theme tokens.
 * Maps semantic color, radius, and typography tokens.
 * Ant Design derives its full palette (hover/active/disabled shades) from these base values.
 */
export function brandToAntdTokens(brand: BrandConfig) {
  const { colors: c, radius: r, typography: t } = brand;
  return {
    // Colors
    colorPrimary: hslToHex(c.primary.h, c.primary.s, c.primary.l),
    colorSuccess: hslToHex(c.success.h, c.success.s, c.success.l),
    colorWarning: hslToHex(c.warning.h, c.warning.s, c.warning.l),
    colorError: hslToHex(c.danger.h, c.danger.s, c.danger.l),
    colorLink: hslToHex(c["blue-ink"].h, c["blue-ink"].s, c["blue-ink"].l),
    // Border radius
    borderRadius: remToPx(r.base),
    borderRadiusSM: remToPx(r.sm),
    borderRadiusLG: remToPx(r.lg),
    // Typography
    fontFamily: t.fontPrimary,
    fontSize: remToPx(t.fsBase),
    fontWeightStrong: parseInt(t.fwBold),
  };
}
