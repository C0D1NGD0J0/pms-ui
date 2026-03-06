"use client";
import { theme as antdTheme, ConfigProvider } from "antd";

import { useTheme } from "./theme.config";
import { brandToAntdTokens } from "./antd-tokens";

/**
 * AntdConfigProvider — wires the live BrandConfig from ThemeContext into
 * Ant Design's ConfigProvider theme tokens.
 *
 * Replaces the bare <ConfigProvider> in layout.tsx. Responds to:
 *   - Brand changes (tenant brand loaded after auth)
 *   - Dark/light mode toggle (algorithm switch)
 *
 * Must be a "use client" component so it can read from ThemeContext.
 */
export function AntdConfigProvider({ children }: { children: React.ReactNode }) {
  const { brand, theme } = useTheme();

  return (
    <ConfigProvider
      theme={{
        algorithm:
          theme === "dark"
            ? antdTheme.darkAlgorithm
            : antdTheme.defaultAlgorithm,
        token: brandToAntdTokens(brand),
      }}
    >
      {children}
    </ConfigProvider>
  );
}
