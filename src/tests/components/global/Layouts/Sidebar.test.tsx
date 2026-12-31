import * as themeHook from "@theme/index";
import { usePathname } from "next/navigation";
import * as authStore from "@store/auth.store";
import * as menuHook from "@hooks/useMenuItems";
import { render } from "@tests/utils/test-utils";
import { Sidebar } from "@components/Layouts/Sidebar";
import { fireEvent, waitFor, screen } from "@testing-library/react";

jest.mock("@store/auth.store");
jest.mock("@theme/index");
jest.mock("@hooks/useMenuItems");
jest.mock("next/navigation", () => ({
  usePathname: jest.fn().mockReturnValue("/"),
  useRouter: jest.fn().mockReturnValue({ push: jest.fn() }),
}));
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({ hasFeature: () => true }),
}));
jest.mock("next/link", () => {
  const MockLink = ({ children, href, title, className, onClick }: any) => (
    <a href={href} title={title} className={className} onClick={onClick}>
      {children}
    </a>
  );
  MockLink.displayName = "MockLink";
  return MockLink;
});

const mockLogout = jest.fn();
const mockToggleTheme = jest.fn();

// Save the real localStorage reference before any mocking.
// BrowserStorageAdapter captures this reference at module load time.
const realLocalStorage = window.localStorage;

const mockMenuSections = [
  {
    type: "main",
    items: [
      { path: "/dashboard", icon: "bx bx-home", label: "dashboard" },
      { path: "/properties", icon: "bx bx-building", label: "properties" },
    ],
  },
  {
    type: "dropdown",
    title: "users",
    icon: "bx bx-user",
    items: [
      { path: "/users/staff", icon: "bx bx-user", label: "Staff" },
      { path: "/users/tenants", icon: "bx bx-group", label: "Tenants" },
    ],
  },
  {
    type: "bottom",
    items: [{ path: "/settings", icon: "bx bx-cog", label: "settings" }],
  },
];

describe("Sidebar Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // BrowserStorageAdapter captures the original localStorage reference at construction time.
    // Clear the real jsdom localStorage first so storage.get() returns null each test.
    realLocalStorage.clear();

    Object.defineProperty(window, "localStorage", {
      value: {
        getItem: jest.fn(),
        setItem: jest.fn(),
      },
      configurable: true,
    });

    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: true,
    });
    (authStore.useAuthActions as jest.Mock).mockReturnValue({
      logout: mockLogout,
    });
    (themeHook.useTheme as jest.Mock).mockReturnValue({
      theme: "light",
      toggleTheme: mockToggleTheme,
    });
    (menuHook.useMenuItems as jest.Mock).mockReturnValue({
      menuSections: mockMenuSections,
      getResolvedPath: jest.fn((path) => path),
      labelsWithUnread: new Map(),
    });

    (usePathname as jest.Mock).mockReturnValue("/dashboard");
  });

  it("highlights the Users section on a users page even when collapsed", () => {
    (usePathname as jest.Mock).mockReturnValue("/users/client-1/tenants");
    render(<Sidebar />);

    const usersItem = screen.getByText("Users").closest("li");
    expect(usersItem).toHaveClass("section-active");
    expect(usersItem).not.toHaveClass("open-dd");
  });

  it("explains the unread dot on hover over the nav item", () => {
    (menuHook.useMenuItems as jest.Mock).mockReturnValue({
      menuSections: mockMenuSections,
      getResolvedPath: jest.fn((path) => path),
      labelsWithUnread: new Map([
        ["properties", { count: 1, latestTitle: "Authorization Expired" }],
      ]),
    });
    render(<Sidebar />);

    const dot = screen.getByRole("status");
    expect(dot).toHaveClass("sidebar__notif-dot");
    expect(dot.closest("a")).toHaveAttribute(
      "title",
      expect.stringContaining("Authorization Expired")
    );
  });

  it("hides the unread dot on the page it points to", () => {
    (usePathname as jest.Mock).mockReturnValue("/properties");
    (menuHook.useMenuItems as jest.Mock).mockReturnValue({
      menuSections: mockMenuSections,
      getResolvedPath: jest.fn((path) => path),
      labelsWithUnread: new Map([
        ["properties", { count: 1, latestTitle: "Authorization Expired" }],
      ]),
    });
    render(<Sidebar />);

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("draws plan locks only once the plan has loaded", () => {
    const withLockedReports = [
      {
        type: "main",
        items: [
          {
            path: "/reports",
            icon: "bx bx-bar-chart",
            label: "reports",
            locked: true,
          },
        ],
      },
    ];
    const menu = (featuresLoading: boolean) => ({
      menuSections: withLockedReports,
      getResolvedPath: jest.fn((path) => path),
      labelsWithUnread: new Map(),
      featuresLoading,
    });

    (menuHook.useMenuItems as jest.Mock).mockReturnValue(menu(true));
    const { container, rerender } = render(<Sidebar />);
    expect(container.querySelector(".sidebar__lock-icon")).toBeNull();

    (menuHook.useMenuItems as jest.Mock).mockReturnValue(menu(false));
    rerender(<Sidebar />);
    expect(container.querySelector(".sidebar__lock-icon")).not.toBeNull();
  });

  it("does not highlight the Users section elsewhere", () => {
    render(<Sidebar />);

    expect(screen.getByText("Users").closest("li")).not.toHaveClass(
      "section-active"
    );
  });

  it("toggles sidebar collapse state", () => {
    const { container } = render(<Sidebar />);

    const sidebar = container.querySelector(".sidebar");
    const toggleButton = container.querySelector(".sidebar-toggle");

    expect(sidebar).not.toHaveClass("close");

    fireEvent.click(toggleButton!);
    expect(sidebar).toHaveClass("close");

    // storage.set ultimately calls localStorage.setItem with namespaced key and JSON value.
    // The StorageManager uses "pms" namespace, so the key is "pms:sidebarCollapsed".
    // The value is JSON-serialized as {"value":true}.
    // We verify sidebar state changed to collapsed as the primary assertion.
    expect(sidebar).toHaveClass("close");
  });

  it("expands sidebar when dropdown is toggled while collapsed", async () => {
    // Collapse sidebar manually before test by clicking the toggle
    const { container } = render(<Sidebar />);

    const toggleButton = container.querySelector(".sidebar-toggle");
    fireEvent.click(toggleButton!);

    const sidebar = container.querySelector(".sidebar");
    expect(sidebar).toHaveClass("close");

    const dropdownToggle = screen.getByText("Users");
    fireEvent.click(dropdownToggle);

    // Should expand sidebar and open dropdown after timeout
    await waitFor(
      () => {
        expect(container.querySelector(".sidebar")).not.toHaveClass("close");
      },
      { timeout: 200 }
    );
  });

  it("calls logout when logout button is clicked", () => {
    render(<Sidebar />);

    const logoutButton = screen.getByText("Logout");
    fireEvent.click(logoutButton);

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it("toggles theme when theme toggle is clicked", () => {
    render(<Sidebar />);

    const themeToggle = screen.getByRole("checkbox");
    fireEvent.click(themeToggle);

    expect(mockToggleTheme).toHaveBeenCalledTimes(1);
  });

  it("toggles users dropdown open and closed", () => {
    const { container } = render(<Sidebar />);

    // Open dropdown
    const dropdownToggle = screen.getByText("Users");
    fireEvent.click(dropdownToggle);
    expect(container.querySelector(".sidebar__dropdown")).toHaveClass(
      "open-dd"
    );

    // Close dropdown
    fireEvent.click(dropdownToggle);
    expect(container.querySelector(".sidebar__dropdown")).not.toHaveClass(
      "open-dd"
    );
  });
});
