"use client";

import Image from "next/image";
import { useTheme } from "@theme/theme.config";
import defaultBrand from "@theme/brand.default.json";

interface TenantLogoProps {
  variant?: "full" | "compact";
  /** Background context: "dark" picks the white-text logo (e.g. navbar), "light" picks the dark-text logo */
  on?: "light" | "dark";
  width?: number;
  height?: number;
  className?: string;
}

const TenantLogo: React.FC<TenantLogoProps> = ({
  variant = "full",
  on,
  width = 140,
  height = 40,
  className,
}) => {
  const { brand, theme } = useTheme();
  const identity = brand.identity ?? defaultBrand.identity;

  // Use explicit `on` prop if provided, otherwise fall back to global theme
  const needsDarkVariant = on ? on === "dark" : theme === "dark";

  const defaultFull = needsDarkVariant
    ? "/assets/imgs/logo-compact-dark.svg"
    : "/assets/imgs/logo-compact-light.svg";
  const defaultCompact = "/assets/imgs/logo-icon.svg";

  const src =
    variant === "compact"
      ? (identity.logoIconUrl ?? identity.logoUrl ?? defaultCompact)
      : (identity.logoUrl ?? defaultFull);

  // External URLs (CDN-hosted tenant logos) need unoptimized rendering
  const isExternal = src.startsWith("http");

  return (
    <Image
      src={src}
      alt={identity.appName}
      width={width}
      height={height}
      className={className}
      style={{ objectFit: "contain", width: width, height: height }}
      unoptimized={isExternal}
      priority
    />
  );
};

export default TenantLogo;
