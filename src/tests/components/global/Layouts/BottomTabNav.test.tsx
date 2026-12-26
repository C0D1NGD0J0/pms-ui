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
  const MockLink = ({ children, href, onClick, className, title }: any) => (
    <a href={href} onClick={onClick} className={className} title={title}>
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
      { path: "/dashboard", icon: "bx bxs-dashboard", label: "dashboard" },
      { path: "/lease", icon: "bx bx-book-open", label: "leases" },
      {
        path: "/service-requests",
        icon: "bx bx-wrench",
        label: "serviceRequests",
      },
      { path: "/payments", icon: "bx bx-credit-card", label: "payments" },
      { path: "/guest-requests", icon: "bx bx-id-card", label: "guestPasses" },
      { path: "/messages", icon: "bx bx-envelope", label: "messages" },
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
      labelsWithUnread: new Map(),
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

    expect(screen.getByText("Home")).toBeInTheDocument();
    expect(screen.getByText("Lease")).toBeInTheDocument();
    expect(screen.getByText("Repairs")).toBeInTheDocument();
    expect(screen.getByText("Payments")).toBeInTheDocument();
  });

  it("labels the unread badge with the count and newest notification", () => {
    (menuHook.useMenuItems as jest.Mock).mockReturnValue({
      menuSections: mockMenuSections,
      getResolvedPath: jest.fn((path: string) => path),
      labelsWithUnread: new Map([
        ["payments", { count: 2, latestTitle: "Rent Payment Overdue" }],
      ]),
    });

    render(<BottomTabNav />, { withAuth: false });

    const badge = screen.getByRole("status");
    expect(badge).toHaveClass("bottom-tab-nav__badge");
    expect(badge).toHaveAttribute("aria-label", expect.stringContaining("2"));
    expect(badge.closest("a")).toHaveAttribute(
      "title",
      expect.stringContaining("Rent Payment Overdue")
    );
  });

  it("does not render overflow items in the tab bar", () => {
    render(<BottomTabNav />, { withAuth: false });

    // 5th and 6th items should not appear directly in the nav
    const nav = screen.getByRole("navigation");
    expect(nav).not.toHaveTextContent("Guests");
    expect(nav).not.toHaveTextContent("Messages");
  });

  it("active tab gets active class based on pathname", () => {
    // Mock menu with a path that matches test-utils default pathname "/"
    (menuHook.useMenuItems as jest.Mock).mockReturnValue({
      menuSections: [
        {
          type: "main",
          items: [
            { path: "/", icon: "bx bxs-dashboard", label: "dashboard" },
            ...mockMenuSections[0].items.slice(1),
          ],
        },
      ],
      getResolvedPath: jest.fn((path: string) => path),
      labelsWithUnread: new Map(),
    });

    render(<BottomTabNav />, { withAuth: false });

    const homeLink = screen.getByText("Home").closest("a");
    expect(homeLink?.className).toContain("bottom-tab-nav__item--active");
  });

  it("non-active tabs do not have active class", () => {
    mockUsePathnameFn.mockReturnValue("/dashboard");

    render(<BottomTabNav />, { withAuth: false });

    const leasesLink = screen.getByText("Lease").closest("a");
    expect(leasesLink?.className).not.toContain("bottom-tab-nav__item--active");
  });

  it("moves items flagged inMoreMenu out of the tab bar so later items take their tab", () => {
    (menuHook.useMenuItems as jest.Mock).mockReturnValue({
      menuSections: [
        {
          type: "main",
          items: [
            {
              path: "/dashboard",
              icon: "bx bxs-dashboard",
              label: "dashboard",
            },
            { path: "/my-unit", icon: "bx bx-building-house", label: "myUnit" },
            {
              path: "/service-requests",
              icon: "bx bx-wrench",
              label: "serviceRequests",
              inMoreMenu: true,
            },
            { path: "/payments", icon: "bx bx-wallet", label: "payments" },
            {
              path: "/facility",
              icon: "bx bx-droplet",
              label: "serviceCharge",
            },
          ],
        },
      ],
      getResolvedPath: jest.fn((path: string) => path),
      labelsWithUnread: new Map(),
    });

    render(<BottomTabNav />, { withAuth: false });

    const nav = screen.getByRole("navigation");
    const tabHrefs = Array.from(nav.querySelectorAll("a")).map((link) =>
      link.getAttribute("href")
    );
    expect(tabHrefs).toEqual([
      "/dashboard",
      "/my-unit",
      "/payments",
      "/facility",
    ]);

    fireEvent.click(screen.getByLabelText("More options"));
    const sheetLinks = Array.from(
      screen.getByRole("dialog").querySelectorAll("a")
    ).map((link) => link.getAttribute("href"));
    expect(sheetLinks).toEqual(["/service-requests"]);
  });

  it("opens bottom sheet when More clicked", () => {
    render(<BottomTabNav />, { withAuth: false });

    // Bottom sheet should not be visible initially
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Click More button
    fireEvent.click(screen.getByLabelText("More options"));

    // Bottom sheet should now be visible with overflow items
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Guest Passes")).toBeInTheDocument();
    expect(screen.getByText("Messages")).toBeInTheDocument();
  });

  it("calls setShellMode when Switch to Web View is clicked", () => {
    render(<BottomTabNav />, { withAuth: false });

    fireEvent.click(screen.getByLabelText("More options"));
    fireEvent.click(screen.getByText("Switch to Web View"));

    expect(mockSetShellMode).toHaveBeenCalledWith("web");
  });

  it("calls logout when Logout is clicked", () => {
    render(<BottomTabNav />, { withAuth: false });

    fireEvent.click(screen.getByLabelText("More options"));
    fireEvent.click(screen.getByText("Logout"));

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it("does not show Install App when canInstall is false", () => {
    render(<BottomTabNav />, { withAuth: false });

    fireEvent.click(screen.getByLabelText("More options"));

    expect(screen.queryByText("Install App")).not.toBeInTheDocument();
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
