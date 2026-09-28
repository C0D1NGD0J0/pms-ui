import type { Theme } from "@interfaces/common.interface";

import defaultBrand from "./brand.default.json";
import type { BrandIdentity, BrandConfig, ColorToken } from "./brand.types";

export type {
  BrandConfig,
  BrandColors,
  ColorToken,
  BrandIdentity,
} from "./brand.types";

export const DEFAULT_BRAND = defaultBrand as BrandConfig;

// Keep in sync with $dark-brand-ink-min-lightness in _variables.scss.
const DARK_BRAND_INK_MIN_LIGHTNESS = 58;
// How much darker the gradient end (brand-deep) is than the tenant's brand.
const BRAND_DEEP_LIGHTNESS_DROP = 7;

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Convert HSL components to #RRGGBB hex (Ant Design requires hex, not CSS vars). */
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

function withLightness(token: ColorToken, lightness: number): ColorToken {
  return { ...token, l: `${Math.min(100, Math.max(0, lightness))}%` };
}

function isColorToken(value: unknown): value is ColorToken {
  if (!value || typeof value !== "object") return false;
  const token = value as Record<string, unknown>;
  return (
    typeof token.h === "number" &&
    typeof token.s === "string" &&
    typeof token.l === "string"
  );
}

/**
 * The branding API returns the backend's full merged config (all colors,
 * radius, typography…). Only identity + primary/secondary are tenant-brandable.
 */
function toBrandConfig(raw: unknown): BrandConfig {
  const data = (raw ?? {}) as {
    identity?: Partial<BrandIdentity>;
    colors?: Record<string, unknown>;
  };
  const primary = data.colors?.primary;
  const secondary = data.colors?.secondary;

  return {
    identity: { ...DEFAULT_BRAND.identity, ...(data.identity ?? {}) },
    colors: {
      primary: isColorToken(primary) ? primary : DEFAULT_BRAND.colors.primary,
      ...(isColorToken(secondary) ? { secondary } : {}),
    },
  };
}

// ─── Load tenant brand ───────────────────────────────────────────────────────

const brandCache = new Map<string, BrandConfig>();

/**
 * Load an enterprise tenant's brand from the API (S3-backed JSON on the
 * backend). Falls back to the default brand on any error.
 */
export async function loadBrand(cuid?: string): Promise<BrandConfig> {
  if (!cuid) return DEFAULT_BRAND;
  if (brandCache.has(cuid)) return brandCache.get(cuid)!;

  try {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "";
    const res = await fetch(`${apiBase}/api/v1/branding/${cuid}`);
    if (res.ok) {
      const config = toBrandConfig(await res.json());
      brandCache.set(cuid, config);
      return config;
    }
  } catch {
    // Network error — fall through to default
  }

  return DEFAULT_BRAND;
}

// ─── Apply to CSS ────────────────────────────────────────────────────────────

const BRAND_CSS_TOKENS = [
  "primary",
  "brand",
  "brand-ink",
  "brand-deep",
  "secondary",
] as const;

function setColorToken(root: HTMLElement, name: string, token: ColorToken) {
  root.style.setProperty(`--color-${name}-h`, String(token.h));
  root.style.setProperty(`--color-${name}-s`, token.s);
  root.style.setProperty(`--color-${name}-l`, token.l);
}

/**
 * Write a tenant's brand colors inline on <html>. SCSS emits every default on
 * :root, so this only runs for enterprise tenants. Dark mode (on <body>) leaves
 * the brand tokens alone and only lifts brand-ink's lightness.
 */
export function applyBrandToCss(config: BrandConfig): void {
  const root = document.documentElement;
  const { primary, secondary } = config.colors;

  setColorToken(root, "primary", primary);
  setColorToken(root, "brand", primary);
  setColorToken(root, "brand-ink", primary);
  setColorToken(
    root,
    "brand-deep",
    withLightness(primary, parseFloat(primary.l) - BRAND_DEEP_LIGHTNESS_DROP)
  );
  if (secondary) setColorToken(root, "secondary", secondary);
}

/** Remove any tenant brand overrides so the SCSS defaults apply again. */
export function clearBrandFromCss(): void {
  const root = document.documentElement;
  for (const name of BRAND_CSS_TOKENS) {
    for (const channel of ["h", "s", "l"]) {
      root.style.removeProperty(`--color-${name}-${channel}`);
    }
  }
}

// ─── Apply to <head> ─────────────────────────────────────────────────────────

/**
 * Update <head> elements (favicon, apple-touch-icon, manifest, title)
 * based on the tenant's brand identity.
 */
export function applyBrandToHead(config: BrandConfig, cuid?: string): void {
  if (typeof document === "undefined") return;
  const { identity } = config;

  setHeadLink("icon", identity.faviconUrl);
  setHeadLink("apple-touch-icon", identity.appleTouchIconUrl);

  if (cuid) {
    setHeadLink("manifest", `/api/manifest/${cuid}`);
  }

  if (identity.appName && identity.appName !== DEFAULT_BRAND.identity.appName) {
    document.title = `${identity.appName} — Property Management`;
  }
}

/** Upsert a <link rel="..."> tag in <head>. */
function setHeadLink(rel: string, href: string | null): void {
  if (!href) return;
  let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    document.head.appendChild(link);
  }
  link.href = href;
}

// ─── Ant Design tokens ───────────────────────────────────────────────────────

// Non-brand antd tokens mirror the SCSS defaults ($success-color, $warning-color,
// $danger-color, $blue-ink-color, $radius, $typography) — tenants can't change them.
const ANTD_BASE_TOKENS = {
  colorSuccess: hslToHex(130, "100%", "37%"),
  colorWarning: hslToHex(37, "100%", "67%"),
  colorError: hslToHex(0, "100%", "50%"),
  borderRadius: 5,
  borderRadiusSM: 2,
  borderRadiusLG: 8,
  fontFamily: '"Roboto", sans-serif',
  fontSize: 14,
  fontWeightStrong: 600,
};
const LIGHT_LINK_COLOR = hslToHex(204, "88%", "17%");

/**
 * Ant Design tokens for the active brand + theme. In dark mode the brand color
 * gets the same lightness lift as the brand-ink CSS token so it stays readable.
 */
export function brandToAntdTokens(brand: BrandConfig, theme: Theme = "light") {
  const { primary } = brand.colors;
  const accent =
    theme === "dark"
      ? withLightness(
          primary,
          Math.max(DARK_BRAND_INK_MIN_LIGHTNESS, parseFloat(primary.l))
        )
      : primary;
  const colorPrimary = hslToHex(accent.h, accent.s, accent.l);

  return {
    ...ANTD_BASE_TOKENS,
    colorPrimary,
    colorLink: theme === "dark" ? colorPrimary : LIGHT_LINK_COLOR,
  };
}
