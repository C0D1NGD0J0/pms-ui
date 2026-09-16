"use client";
import storage from "@utils/storage";
import { ThemeContextType, Theme } from "@interfaces/index";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import type { BrandConfig } from "./brand";
import defaultBrand from "./brand.default.json";
import { applyBrandToHead, applyBrandToCss, loadBrand } from "./brand";

export const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
  brand: defaultBrand as BrandConfig,
  applyBrand: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<Theme>("light");
  const [brand, setBrand] = useState<BrandConfig>(defaultBrand as BrandConfig);

  useEffect(() => {
    const savedTheme = storage.get<Theme>("theme", "local");
    if (savedTheme) {
      setTheme(savedTheme);
      applyTheme(savedTheme);
    } else {
      applyTheme("light");
    }

    // Apply the default brand immediately so CSS custom properties are set
    // before any tenant-specific brand is loaded.
    applyBrandToCss(defaultBrand as BrandConfig);
  }, []);

  const applyTheme = (selectedTheme: Theme) => {
    document.body.setAttribute("data-theme", selectedTheme);
  };

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    storage.set("theme", newTheme, "local");
    applyTheme(newTheme);
  };

  const applySelectedTheme = useCallback((selectedTheme: Theme) => {
    setTheme(selectedTheme);
    storage.set("theme", selectedTheme, "local");
    applyTheme(selectedTheme);
  }, []);

  const applyBrand = useCallback((config: BrandConfig) => {
    applyBrandToCss(config);
    setBrand(config);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme: applySelectedTheme,
        brand,
        applyBrand,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

// Convenience hook for loading a tenant brand after auth resolves.
// Call this from ClientBootstrap (or any post-auth component) once the
// client cuid is available.
export function useTenantBrand() {
  const { applyBrand } = useTheme();

  return useCallback(
    async (cuid: string) => {
      const config = await loadBrand(cuid);
      applyBrand(config);
      applyBrandToHead(config, cuid);
    },
    [applyBrand]
  );
}
