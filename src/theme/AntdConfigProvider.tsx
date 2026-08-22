"use client";
import { ConfigProvider } from "antd";

import { useTheme } from "./theme.config";
import { brandToAntdTokens } from "./brand";

/**
 * AntdConfigProvider — wires the live BrandConfig from ThemeContext into
 * Ant Design's ConfigProvider theme tokens.
 *
 * Replaces the bare <ConfigProvider> in layout.tsx. Responds to:
 *   - Brand changes (tenant brand loaded after auth)
 *
 * Dark mode is handled entirely via CSS custom properties — the same
 * `themeColor()` values that SCSS reads are also fed to `brandToAntdTokens()`,
 * so antd tokens automatically follow the CSS variable remapping in
 * `[data-theme="dark"]`. No separate algorithm needed.
 *
 * Must be a "use client" component so it can read from ThemeContext.
 */
export function AntdConfigProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { brand } = useTheme();

  return (
    <ConfigProvider
      theme={{
        token: brandToAntdTokens(brand),
      }}
    >
      {children}
    </ConfigProvider>
  );
}
