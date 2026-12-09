import { Loading } from "@components/Loading";
import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";

// Mock Next.js Image component
jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt, width, height, className }: any) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
    />
  ),
}));

// Mock the theme context for TenantLogo
jest.mock("@theme/theme.config", () => ({
  useTheme: () => ({
    brand: {
      identity: {
        appName: "PropertyDesk",
        logoUrl: null,
        logoIconUrl: null,
        faviconUrl: null,
        appleTouchIconUrl: null,
        primaryHex: null,
      },
    },
    theme: "light",
    toggleTheme: jest.fn(),
    setTheme: jest.fn(),
    applyBrand: jest.fn(),
  }),
}));

describe("Loading Component", () => {
  it("renders with fallback when description is empty", () => {
    render(<Loading description="" />);

    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows logo when showLogo is true", () => {
    render(<Loading showLogo />);

    const logo = screen.getByAltText("PropertyDesk");
    expect(logo).toBeInTheDocument();
    expect(logo).toHaveAttribute("width", "80");
    expect(logo).toHaveAttribute("height", "80");
  });

  it("does not show cancel button by default", () => {
    render(<Loading />);

    expect(
      screen.queryByRole("button", { name: "Cancel" })
    ).not.toBeInTheDocument();
  });

  it("calls onClose when cancel button is clicked", () => {
    const mockOnClose = jest.fn();
    render(<Loading isCloseable onClose={mockOnClose} />);

    const cancelButton = screen.getByRole("button", { name: "Cancel" });
    fireEvent.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("does not show cancel button when custom button is provided", () => {
    const mockOnClose = jest.fn();
    const customBtn = <button data-testid="custom-btn">Custom Action</button>;

    render(<Loading isCloseable onClose={mockOnClose} customBtn={customBtn} />);

    expect(
      screen.queryByRole("button", { name: "Cancel" })
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("custom-btn")).toBeInTheDocument();
  });
});
