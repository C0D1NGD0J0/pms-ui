import defaultBrand from "./brand.default.json";
import type { BrandConfig } from "./brand.types";

/**
 * Load a tenant's brand config.
 *
 * Resolution order:
 *   1. /brands/{cuid}.json  — static file served by Next.js from public/brands/
 *   2. brand.default.json   — bundled fallback (current design palette)
 *
 * Tenant files live in public/brands/{cuid}.json.  They only need to include
 * the keys they want to override — missing keys are filled from the default.
 */
export async function loadBrand(cuid?: string): Promise<BrandConfig> {
  if (cuid) {
    try {
      const res = await fetch(`/brands/${cuid}.json`, { cache: "no-store" });
      if (res.ok) {
        const tenant = (await res.json()) as Partial<BrandConfig>;
        // Merge: tenant values take precedence, default fills any gaps
        return { ...(defaultBrand as BrandConfig), ...tenant };
      }
    } catch {
      // Network error or JSON parse failure — fall through to default
    }
  }
  return defaultBrand as BrandConfig;
}

/**
 * Apply a BrandConfig to the document root as CSS custom properties.
 * All SCSS themeColor() calls resolve through these variables at runtime.
 *
 * Called by ThemeProvider on mount (with default brand) and again after
 * authentication when the tenant cuid is known.
 */
export function applyBrandToCss(config: BrandConfig): void {
  const root = document.documentElement;
  for (const [name, token] of Object.entries(config) as [
    string,
    { h: number; s: string; l: string },
  ][]) {
    root.style.setProperty(`--color-${name}-h`, String(token.h));
    root.style.setProperty(`--color-${name}-s`, token.s);
    root.style.setProperty(`--color-${name}-l`, token.l);
  }
}
