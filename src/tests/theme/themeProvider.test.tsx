import React from "react";
import storage from "@utils/storage";
import type { BrandConfig } from "@theme/brand";
import { ThemeProvider, useTheme } from "@theme/theme.config";
import { fireEvent, render, screen } from "@testing-library/react";

const tenantBrand: BrandConfig = {
  identity: {
    appName: "AcmeProp",
    logoUrl: null,
    logoIconUrl: null,
    faviconUrl: null,
    appleTouchIconUrl: null,
    primaryHex: null,
  },
  colors: { primary: { h: 10, s: "80%", l: "40%" } },
};

function Probe() {
  const { brandReady, brand, applyBrand } = useTheme();
  return (
    <>
      <span data-testid="ready">{String(brandReady)}</span>
      <span data-testid="app">{brand.identity.appName}</span>
      <button onClick={() => applyBrand(tenantBrand)}>apply</button>
      <button onClick={() => applyBrand(null)}>reset</button>
    </>
  );
}

const inlineVar = (name: string) =>
  document.documentElement.style.getPropertyValue(name);

describe("ThemeProvider", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("style");
  });

  it("defaults brandReady to false outside a provider", () => {
    render(<Probe />);
    expect(screen.getByTestId("ready")).toHaveTextContent("false");
  });

  it("is brandReady on mount without writing inline brand vars (SCSS owns defaults)", () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );

    expect(screen.getByTestId("ready")).toHaveTextContent("true");
    expect(inlineVar("--color-primary-h")).toBe("");
    expect(inlineVar("--color-brand-h")).toBe("");
  });

  it("exposes the default brand identity", () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    expect(screen.getByTestId("app")).toHaveTextContent("PropertyDesk");
  });

  it("applies a tenant brand and resets back to defaults", () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "apply" }));
    expect(screen.getByTestId("app")).toHaveTextContent("AcmeProp");
    expect(inlineVar("--color-brand-h")).toBe("10");

    fireEvent.click(screen.getByRole("button", { name: "reset" }));
    expect(screen.getByTestId("app")).toHaveTextContent("PropertyDesk");
    expect(inlineVar("--color-brand-h")).toBe("");
  });
});

describe("ThemeProvider — clearTheme", () => {
  function ThemeProbe() {
    const { theme, setTheme, clearTheme } = useTheme();
    return (
      <>
        <span data-testid="theme">{theme}</span>
        <button onClick={() => setTheme("dark")}>dark</button>
        <button onClick={clearTheme}>clear</button>
      </>
    );
  }

  afterEach(() => {
    storage.remove("theme", "local");
    document.body.removeAttribute("data-theme");
  });

  it("forgets the saved theme and falls back to light", () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByText("dark"));
    expect(storage.get("theme", "local")).toBe("dark");
    expect(document.body).toHaveAttribute("data-theme", "dark");

    fireEvent.click(screen.getByText("clear"));
    expect(storage.get("theme", "local")).toBeNull();
    expect(screen.getByTestId("theme")).toHaveTextContent("light");
    expect(document.body).toHaveAttribute("data-theme", "light");
  });
});
