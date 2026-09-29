"use client";
import { ConfigProvider } from "antd";

import { useTheme } from "./theme.config";
import { brandToAntdTokens } from "./brand";

/**
 * AntdConfigProvider — drives Ant Design tokens from the active brand + theme.
 *
 * antd needs static hex tokens (it can't read our CSS custom properties), so
 * it doesn't follow the SCSS dark remaps by itself. Dark surfaces for antd
 * components are hand-themed in SCSS (_table.scss, _panel.scss, _badge.scss);
 * here we only lighten the brand primary in dark mode to match brand-ink.
 *
 * Must be a "use client" component so it can read from ThemeContext.
 */
export function AntdConfigProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { brand, theme } = useTheme();

  return (
    <ConfigProvider theme={{ token: brandToAntdTokens(brand, theme) }}>
      {children}
    </ConfigProvider>
  );
}
