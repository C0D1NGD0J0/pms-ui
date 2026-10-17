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
import {
  clearBrandFromCss,
  applyBrandToHead,
  applyBrandToCss,
  DEFAULT_BRAND,
  loadBrand,
} from "./brand";

export const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
  clearTheme: () => {},
  brand: DEFAULT_BRAND,
  brandReady: false,
  applyBrand: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<Theme>("light");
  const [brand, setBrand] = useState<BrandConfig>(DEFAULT_BRAND);
  const [brandReady, setBrandReady] = useState(false);

  useEffect(() => {
    const savedTheme = storage.get<Theme>("theme", "local");
    if (savedTheme) {
      setTheme(savedTheme);
      applyTheme(savedTheme);
    } else {
      applyTheme("light");
    }

    // Default brand colors are emitted by SCSS on :root, so nothing to apply.
    setBrandReady(true);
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

  // Logout: forget this user's choice so the next person starts on the default
  const clearTheme = useCallback(() => {
    storage.remove("theme", "local");
    setTheme("light");
    applyTheme("light");
  }, []);

  // null resets to the default (SCSS) brand — e.g. non-enterprise account.
  const applyBrand = useCallback((config: BrandConfig | null) => {
    if (config) {
      applyBrandToCss(config);
      setBrand(config);
    } else {
      clearBrandFromCss();
      setBrand(DEFAULT_BRAND);
    }
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme: applySelectedTheme,
        clearTheme,
        brand,
        brandReady,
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

// Loads/resets the white-label brand. AppBootstrap calls `load` only for
// clients with the whiteLabelling entitlement (enterprise) and `reset` otherwise.
export function useTenantBrand() {
  const { applyBrand } = useTheme();

  const load = useCallback(
    async (cuid: string) => {
      const config = await loadBrand(cuid);
      applyBrand(config);
      applyBrandToHead(config, cuid);
    },
    [applyBrand]
  );

  const reset = useCallback(() => applyBrand(null), [applyBrand]);

  return { load, reset };
}
