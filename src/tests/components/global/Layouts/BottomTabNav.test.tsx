import * as logoutHook from "@hooks/useLogout";
import * as menuHook from "@hooks/useMenuItems";
import { render } from "@tests/utils/test-utils";
import * as shellModeHook from "@hooks/useShellMode";
import * as pwaInstallHook from "@hooks/usePWAInstall";
import { fireEvent, screen } from "@testing-library/react";
import { BottomTabNav } from "@components/Layouts/BottomTabNav";

jest.mock("@hooks/useMenuItems");
jest.mock("@hooks/useShellMode");
jest.mock("@hooks/useLogout");
jest.mock("@hooks/usePWAInstall");

const mockUsePathnameFn = jest.fn().mockReturnValue("/other");
jest.mock("next/navigation", () => ({
  usePathname: () => mockUsePathnameFn(),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next/link", () => {
  const MockLink = ({
    children,
    href,
    onClick,
    className,
  }: any) => (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  );
  MockLink.displayName = "MockLink";
  return MockLink;
});

const mockLogout = jest.fn();
const mockSetShellMode = jest.fn();
const mockPromptInstall = jest.fn();

const mockMenuSections = [
  {
    type: "main",
    items: [
      { path: "/dashboard", icon: "bx bxs-dashboard", label: "Dashboard" },
      { path: "/lease", icon: "bx bx-book-open", label: "Leases" },
      { path: "/service-requests", icon: "bx bx-wrench", label: "Requests" },
      { path: "/payments", icon: "bx bx-credit-card", label: "Payments" },
      { path: "/guest-requests", icon: "bx bx-id-card", label: "Guests" },
      { path: "/messages", icon: "bx bx-envelope", label: "Messages" },
    ],
  },
];

describe("BottomTabNav Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockUsePathnameFn.mockReturnValue("/dashboard");

    (menuHook.useMenuItems as jest.Mock).mockReturnValue({
      menuSections: mockMenuSections,
      getResolvedPath: jest.fn((path: string) => path),
      labelsWithUnread: new Set(),
    });

    (shellModeHook.useShellMode as jest.Mock).mockReturnValue({
      shellMode: "app",
      isAppShell: true,
      setShellMode: mockSetShellMode,
      toggleShellMode: jest.fn(),
    });

    (logoutHook.useLogout as jest.Mock).mockReturnValue(mockLogout);

    (pwaInstallHook.usePWAInstall as jest.Mock).mockReturnValue({
      canInstall: false,
      isInstalled: false,
      promptInstall: mockPromptInstall,
    });
  });

  it("renders first 4 menu items as tabs", () => {
    render(<BottomTabNav />, { withAuth: false });

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Leases")).toBeInTheDocument();
    expect(screen.getByText("Requests")).toBeInTheDocument();
    expect(screen.getByText("Payments")).toBeInTheDocument();
  });

  it("does not render overflow items in the tab bar", () => {
    render(<BottomTabNav />, { withAuth: false });

    // 5th and 6th items should not appear directly in the nav
    const nav = screen.getByRole("navigation");
    expect(nav).not.toHaveTextContent("Guests");
    expect(nav).not.toHaveTextContent("Messages");
  });

  it("renders More button", () => {
    render(<BottomTabNav />, { withAuth: false });

    expect(screen.getByText("More")).toBeInTheDocument();
    expect(screen.getByLabelText("More options")).toBeInTheDocument();
  });

  it("active tab gets active class based on pathname", () => {
    // Mock menu with a path that matches test-utils default pathname "/"
    (menuHook.useMenuItems as jest.Mock).mockReturnValue({
      menuSections: [
        {
          type: "main",
          items: [
            { path: "/", icon: "bx bxs-dashboard", label: "Home" },
            ...mockMenuSections[0].items.slice(1),
          ],
        },
      ],
      getResolvedPath: jest.fn((path: string) => path),
      labelsWithUnread: new Set(),
    });

    render(<BottomTabNav />, { withAuth: false });

    const homeLink = screen.getByText("Home").closest("a");
    expect(homeLink?.className).toContain("bottom-tab-nav__item--active");
  });

  it("non-active tabs do not have active class", () => {
    mockUsePathnameFn.mockReturnValue("/dashboard");

    render(<BottomTabNav />, { withAuth: false });

    const leasesLink = screen.getByText("Leases").closest("a");
    expect(leasesLink?.className).not.toContain("bottom-tab-nav__item--active");
  });

  it("opens bottom sheet when More clicked", () => {
    render(<BottomTabNav />, { withAuth: false });

    // Bottom sheet should not be visible initially
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Click More button
    fireEvent.click(screen.getByLabelText("More options"));

    // Bottom sheet should now be visible with overflow items
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Guests")).toBeInTheDocument();
    expect(screen.getByText("Messages")).toBeInTheDocument();
  });

  it("shows Switch to Web View in more menu", () => {
    render(<BottomTabNav />, { withAuth: false });

    fireEvent.click(screen.getByLabelText("More options"));

    expect(screen.getByText("Switch to Web View")).toBeInTheDocument();
  });

  it("calls setShellMode when Switch to Web View is clicked", () => {
    render(<BottomTabNav />, { withAuth: false });

    fireEvent.click(screen.getByLabelText("More options"));
    fireEvent.click(screen.getByText("Switch to Web View"));

    expect(mockSetShellMode).toHaveBeenCalledWith("web");
  });

  it("shows Logout in more menu", () => {
    render(<BottomTabNav />, { withAuth: false });

    fireEvent.click(screen.getByLabelText("More options"));

    expect(screen.getByText("Logout")).toBeInTheDocument();
  });

  it("calls logout when Logout is clicked", () => {
    render(<BottomTabNav />, { withAuth: false });

    fireEvent.click(screen.getByLabelText("More options"));
    fireEvent.click(screen.getByText("Logout"));

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it("has correct navigation aria-label", () => {
    render(<BottomTabNav />, { withAuth: false });

    const nav = screen.getByRole("navigation");
    expect(nav).toHaveAttribute("aria-label", "Main navigation");
  });

  it("does not show Install App when canInstall is false", () => {
    render(<BottomTabNav />, { withAuth: false });

    fireEvent.click(screen.getByLabelText("More options"));

    expect(screen.queryByText("Install App")).not.toBeInTheDocument();
  });

  it("shows Install App button when canInstall is true", () => {
    (pwaInstallHook.usePWAInstall as jest.Mock).mockReturnValue({
      canInstall: true,
      isInstalled: false,
      promptInstall: mockPromptInstall,
    });

    render(<BottomTabNav />, { withAuth: false });

    fireEvent.click(screen.getByLabelText("More options"));

    expect(screen.getByText("Install App")).toBeInTheDocument();
  });

  it("calls promptInstall when Install App is clicked", () => {
    (pwaInstallHook.usePWAInstall as jest.Mock).mockReturnValue({
      canInstall: true,
      isInstalled: false,
      promptInstall: mockPromptInstall,
    });

    render(<BottomTabNav />, { withAuth: false });

    fireEvent.click(screen.getByLabelText("More options"));
    fireEvent.click(screen.getByText("Install App"));

    expect(mockPromptInstall).toHaveBeenCalledTimes(1);
  });
});
