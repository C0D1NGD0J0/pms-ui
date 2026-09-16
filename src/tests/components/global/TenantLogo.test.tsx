import { screen } from "@testing-library/react";
import TenantLogo from "@components/TenantLogo";
import { render } from "@tests/utils/test-utils";

// Mock Next.js Image component
jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt, width, height, className, ...rest }: any) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      data-unoptimized={rest.unoptimized ? "true" : undefined}
    />
  ),
}));

// Mock the theme context
const mockBrand = {
  identity: {
    appName: "PropertyDesk",
    logoUrl: null,
    logoIconUrl: null,
    faviconUrl: null,
    appleTouchIconUrl: null,
    primaryHex: null,
  },
  colors: {} as any,
  radius: {} as any,
  typography: {} as any,
  motion: {} as any,
};

const mockUseTheme = jest.fn().mockReturnValue({
  brand: mockBrand,
  theme: "light",
  toggleTheme: jest.fn(),
  setTheme: jest.fn(),
  applyBrand: jest.fn(),
});

jest.mock("@theme/theme.config", () => ({
  useTheme: () => mockUseTheme(),
}));

describe("TenantLogo Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseTheme.mockReturnValue({
      brand: mockBrand,
      theme: "light",
      toggleTheme: jest.fn(),
      setTheme: jest.fn(),
      applyBrand: jest.fn(),
    });
  });

  describe("default PropertyDesk logos (no tenant override)", () => {
    it("renders light logo on light background by default", () => {
      render(<TenantLogo />);

      const img = screen.getByAltText("PropertyDesk");
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute("src", "/assets/imgs/logo-compact-light.svg");
    });

    it("renders dark logo when on='dark' (e.g. navbar)", () => {
      render(<TenantLogo on="dark" />);

      const img = screen.getByAltText("PropertyDesk");
      expect(img).toHaveAttribute("src", "/assets/imgs/logo-compact-dark.svg");
    });

    it("renders dark logo in dark theme mode", () => {
      mockUseTheme.mockReturnValue({
        brand: mockBrand,
        theme: "dark",
        toggleTheme: jest.fn(),
        setTheme: jest.fn(),
        applyBrand: jest.fn(),
      });

      render(<TenantLogo />);

      const img = screen.getByAltText("PropertyDesk");
      expect(img).toHaveAttribute("src", "/assets/imgs/logo-compact-dark.svg");
    });

    it("renders compact variant with icon fallback", () => {
      render(<TenantLogo variant="compact" />);

      const img = screen.getByAltText("PropertyDesk");
      expect(img).toHaveAttribute("src", "/assets/imgs/logo-icon.svg");
    });
  });

  describe("tenant-provided logo (enterprise white-label)", () => {
    const tenantBrand = {
      ...mockBrand,
      identity: {
        appName: "AcmeProp",
        logoUrl: "https://cdn.acme.com/logo.svg",
        logoIconUrl: "https://cdn.acme.com/icon.svg",
        faviconUrl: null,
        appleTouchIconUrl: null,
        primaryHex: "#1a5276",
      },
    };

    it("renders tenant logo URL for full variant", () => {
      mockUseTheme.mockReturnValue({
        brand: tenantBrand,
        theme: "light",
        toggleTheme: jest.fn(),
        setTheme: jest.fn(),
        applyBrand: jest.fn(),
      });

      render(<TenantLogo />);

      const img = screen.getByAltText("AcmeProp");
      expect(img).toHaveAttribute("src", "https://cdn.acme.com/logo.svg");
    });

    it("renders tenant icon URL for compact variant", () => {
      mockUseTheme.mockReturnValue({
        brand: tenantBrand,
        theme: "light",
        toggleTheme: jest.fn(),
        setTheme: jest.fn(),
        applyBrand: jest.fn(),
      });

      render(<TenantLogo variant="compact" />);

      const img = screen.getByAltText("AcmeProp");
      expect(img).toHaveAttribute("src", "https://cdn.acme.com/icon.svg");
    });

    it("marks external URLs as unoptimized", () => {
      mockUseTheme.mockReturnValue({
        brand: tenantBrand,
        theme: "light",
        toggleTheme: jest.fn(),
        setTheme: jest.fn(),
        applyBrand: jest.fn(),
      });

      render(<TenantLogo />);

      const img = screen.getByAltText("AcmeProp");
      expect(img).toHaveAttribute("data-unoptimized", "true");
    });

    it("uses tenant app name as alt text", () => {
      mockUseTheme.mockReturnValue({
        brand: tenantBrand,
        theme: "light",
        toggleTheme: jest.fn(),
        setTheme: jest.fn(),
        applyBrand: jest.fn(),
      });

      render(<TenantLogo />);

      expect(screen.getByAltText("AcmeProp")).toBeInTheDocument();
    });
  });

  describe("props", () => {
    it("applies custom width and height", () => {
      render(<TenantLogo width={200} height={50} />);

      const img = screen.getByAltText("PropertyDesk");
      expect(img).toHaveAttribute("width", "200");
      expect(img).toHaveAttribute("height", "50");
    });

    it("applies custom className", () => {
      render(<TenantLogo className="navbar-logo__img" />);

      const img = screen.getByAltText("PropertyDesk");
      expect(img).toHaveClass("navbar-logo__img");
    });

    it("on prop overrides theme for dark background context", () => {
      // Light theme mode, but on a dark background
      mockUseTheme.mockReturnValue({
        brand: mockBrand,
        theme: "light",
        toggleTheme: jest.fn(),
        setTheme: jest.fn(),
        applyBrand: jest.fn(),
      });

      render(<TenantLogo on="dark" />);

      const img = screen.getByAltText("PropertyDesk");
      expect(img).toHaveAttribute("src", "/assets/imgs/logo-compact-dark.svg");
    });
  });

  describe("fallback when brand.identity is missing", () => {
    it("falls back to default identity when brand has no identity", () => {
      const brandWithoutIdentity = {
        colors: {} as any,
        radius: {} as any,
        typography: {} as any,
        motion: {} as any,
      };

      mockUseTheme.mockReturnValue({
        brand: brandWithoutIdentity,
        theme: "light",
        toggleTheme: jest.fn(),
        setTheme: jest.fn(),
        applyBrand: jest.fn(),
      });

      render(<TenantLogo />);

      const img = screen.getByAltText("PropertyDesk");
      expect(img).toBeInTheDocument();
    });
  });
});
