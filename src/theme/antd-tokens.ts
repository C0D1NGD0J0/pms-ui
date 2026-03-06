import type { BrandConfig } from "./brand.types";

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

/**
 * Convert a BrandConfig into Ant Design 5.x theme tokens.
 * Only the semantic color tokens are mapped — Ant Design derives the full
 * palette (hover/active/disabled shades) from these base values automatically.
 */
export function brandToAntdTokens(brand: BrandConfig) {
  return {
    colorPrimary: hslToHex(brand.primary.h, brand.primary.s, brand.primary.l),
    colorSuccess: hslToHex(brand.success.h, brand.success.s, brand.success.l),
    colorWarning: hslToHex(brand.warning.h, brand.warning.s, brand.warning.l),
    colorError: hslToHex(brand.danger.h, brand.danger.s, brand.danger.l),
    colorLink: hslToHex(brand["blue-ink"].h, brand["blue-ink"].s, brand["blue-ink"].l),
  };
}
