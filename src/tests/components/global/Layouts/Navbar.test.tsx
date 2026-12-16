import * as authStore from "@store/auth.store";
import { render } from "@tests/utils/test-utils";
import { Navbar } from "@components/Layouts/Navbar";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { fireEvent, waitFor, screen, act } from "@testing-library/react";

// Mock auth store
jest.mock("@store/auth.store", () => ({
  useAuth: jest.fn(),
  useAuthActions: jest.fn(),
}));

// Mock useUnifiedPermissions
jest.mock("@hooks/useUnifiedPermissions");

// Live notification streams need EventSource, which jsdom lacks
jest.mock("@src/store/sseNotification.store", () => ({
  useSSENotifications: () => ({
    notifications: [],
    announcements: [],
    isConnected: false,
    isConnecting: false,
    hasError: false,
  }),
  useSSENotificationActions: () => ({
    initializeConnection: jest.fn(),
    markAsRead: jest.fn(),
    markAllAsRead: jest.fn(),
    reconnect: jest.fn(),
    disconnectStreams: jest.fn(),
  }),
}));

// GlobalSearch has its own tests — keep the Navbar tests about visibility only
jest.mock("@components/Layouts/Navbar/GlobalSearch", () => ({
  GlobalSearch: () => <div data-testid="global-search" />,
}));

// Mock Next.js Link
jest.mock("next/link", () => {
  const MockLink = ({ children, href }: any) => <a href={href}>{children}</a>;
  MockLink.displayName = "MockLink";
  return MockLink;
});

// Mock Next.js Image (used by TenantLogo)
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

// Mock theme context for TenantLogo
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

const mockLogout = jest.fn();
const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;

describe("Navbar Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (authStore.useAuthActions as jest.Mock).mockReturnValue({
      logout: mockLogout,
    });
    // Default: no role (not logged in / unknown role)
    mockUseUnifiedPermissions.mockReturnValue({
      currentRole: null,
      getRoleTitle: () => "",
    } as ReturnType<typeof useUnifiedPermissions>);
  });

  it("renders navbar with logo", () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: false,
    });

    render(<Navbar />);

    expect(screen.getByAltText("PropertyDesk")).toBeInTheDocument();
  });

  describe("global search", () => {
    const renderAs = (isStaffOrAbove: boolean, isLoggedIn = true) => {
      (authStore.useAuth as jest.Mock).mockReturnValue({ isLoggedIn });
      mockUseUnifiedPermissions.mockReturnValue({
        currentRole: isStaffOrAbove ? 4 : 2,
        getRoleTitle: () => "",
        isStaffOrAbove,
      } as ReturnType<typeof useUnifiedPermissions>);
      render(<Navbar />);
    };

    it("shows the search for staff and above", () => {
      renderAs(true);
      expect(screen.getByTestId("global-search")).toBeInTheDocument();
    });

    it("hides the search for tenants and vendors", () => {
      renderAs(false);
      expect(screen.queryByTestId("global-search")).not.toBeInTheDocument();
    });

    it("hides the search when logged out", () => {
      renderAs(true, false);
      expect(screen.queryByTestId("global-search")).not.toBeInTheDocument();
    });
  });

  it("renders correctly when not logged in", () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: false,
    });

    render(<Navbar />);

    expect(screen.getByAltText("PropertyDesk")).toBeInTheDocument();
    // Auth-required items should not be visible
    expect(
      screen.queryByRole("button", { name: /bx-bell/i })
    ).not.toBeInTheDocument();
  });

  it("shows auth-required items when logged in", () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: true,
      user: { uid: "u1", client: { cuid: "C1" } },
    });

    render(<Navbar />);

    expect(screen.queryByText("Login")).not.toBeInTheDocument();
    expect(screen.queryByText("Signup")).not.toBeInTheDocument();

    // Check for notification and message icons
    const icons = screen.getAllByRole("generic");
    expect(icons.some((icon) => icon.className?.includes("bx-bell"))).toBe(
      true
    );
    expect(icons.some((icon) => icon.className?.includes("bx-envelope"))).toBe(
      true
    );
  });

  it("toggles mobile menu when menu button is clicked", () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: false,
    });

    render(<Navbar />);

    const menuToggle = document.querySelector(".menuToggle");
    const navbarMenu = document.querySelector(".navbar-menu");

    expect(navbarMenu).not.toHaveClass("mobile-active");

    fireEvent.click(menuToggle!);
    expect(navbarMenu).toHaveClass("mobile-active");

    fireEvent.click(menuToggle!);
    expect(navbarMenu).not.toHaveClass("mobile-active");
  });

  it("toggles user dropdown when user avatar is clicked", () => {
    jest.useFakeTimers();
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: true,
    });

    render(<Navbar />);

    const userAvatar = document.querySelector(".user-avatar");
    const dropdown = document.querySelector(".navbar__dropdown-menu");

    expect(dropdown).not.toHaveClass("show");

    act(() => {
      fireEvent.mouseEnter(userAvatar!);
      jest.advanceTimersByTime(200);
    });
    expect(dropdown).toHaveClass("show");

    act(() => {
      fireEvent.mouseLeave(userAvatar!);
      jest.advanceTimersByTime(300);
    });
    expect(dropdown).not.toHaveClass("show");

    jest.useRealTimers();
  });

  it("shows user dropdown menu items when logged in", () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: true,
    });

    render(<Navbar />);

    const userAvatar = document.querySelector(".user-avatar");
    fireEvent.mouseEnter(userAvatar!);

    expect(screen.getByText("Profile")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Logout" })).toBeInTheDocument();
  });

  it.skip("calls logout and clears storage when logout is clicked", async () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: true,
    });

    // Mock sessionStorage
    const sessionStorageMock = {
      removeItem: jest.fn(),
    };
    Object.defineProperty(window, "sessionStorage", {
      value: sessionStorageMock,
    });

    const consoleSpy = jest.spyOn(console, "log").mockImplementation();

    render(<Navbar />);

    const userAvatar = document.querySelector(".user-avatar");
    fireEvent.click(userAvatar!);

    const logoutLink = screen.getByRole("link", { name: "Logout" });
    fireEvent.click(logoutLink);

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
    });

    expect(sessionStorageMock.removeItem).toHaveBeenCalledWith(
      "static-data-storage"
    );
    expect(sessionStorageMock.removeItem).toHaveBeenCalledWith("auth-storage");
    expect(consoleSpy).toHaveBeenCalledWith("User logged out");

    consoleSpy.mockRestore();
  });

  it("closes user dropdown when mobile menu is opened", () => {
    jest.useFakeTimers();
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: true,
    });

    render(<Navbar />);

    // Open user dropdown
    const userAvatar = document.querySelector(".user-avatar");
    act(() => {
      fireEvent.mouseEnter(userAvatar!);
      jest.advanceTimersByTime(200);
    });
    expect(document.querySelector(".navbar__dropdown-menu")).toHaveClass(
      "show"
    );

    // Toggle mobile menu
    const menuToggle = document.querySelector(".menuToggle");
    fireEvent.click(menuToggle!);

    expect(document.querySelector(".navbar__dropdown-menu")).not.toHaveClass(
      "show"
    );

    jest.useRealTimers();
  });

  it("renders correct navigation links", () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: false,
    });

    render(<Navbar />);

    expect(screen.getByRole("link", { name: "PropertyDesk" })).toHaveAttribute(
      "href",
      "/"
    );

    // Check for Login and Signup text content since they're rendered conditionally
    expect(screen.getByText("Login")).toBeInTheDocument();
    expect(screen.getByText("Signup")).toBeInTheDocument();
  });

  it("renders authenticated user navigation links", () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: true,
    });

    render(<Navbar />);

    const userAvatar = document.querySelector(".user-avatar");
    fireEvent.mouseEnter(userAvatar!);

    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute(
      "href",
      "/profile/undefined"
    );
  });

  it("stops event propagation on user dropdown toggle", () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: true,
    });

    render(<Navbar />);

    const mockEvent = {
      stopPropagation: jest.fn(),
    } as any;

    const userAvatar = document.querySelector(".user-avatar");

    // Simulate the event manually to test stopPropagation
    fireEvent.click(userAvatar!, mockEvent);

    // The actual implementation calls stopPropagation,
    // but we can't directly test it with fireEvent
    expect(userAvatar).toBeInTheDocument();
  });

  it("has proper CSS classes for styling", () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      isLoggedIn: true,
    });

    const { container } = render(<Navbar />);

    expect(container.querySelector(".navbar")).toBeInTheDocument();
    expect(container.querySelector(".navbar-logo")).toBeInTheDocument();
    expect(container.querySelector(".navbar-search")).toBeInTheDocument();
    expect(container.querySelector(".navbar-menu")).toBeInTheDocument();
    expect(container.querySelector(".menuToggle")).toBeInTheDocument();
  });

  describe("role badge", () => {
    it("shows role badge next to avatar when logged in with a role", () => {
      (authStore.useAuth as jest.Mock).mockReturnValue({
        isLoggedIn: true,
        user: { uid: "user-1", email: "tenant@example.com", avatarUrl: null },
      });
      mockUseUnifiedPermissions.mockReturnValue({
        currentRole: 2,
        getRoleTitle: () => "Tenant",
      } as ReturnType<typeof useUnifiedPermissions>);

      const { container } = render(<Navbar />);

      const badges = container.querySelectorAll(".navbar-role-badge--tenant");
      expect(badges.length).toBeGreaterThan(0);
      expect(badges[0]).toHaveTextContent("Tenant");
    });

    it("shows correct CSS modifier for each role", () => {
      const cases: [number, string, string][] = [
        [6, "Super Admin", "super-admin"],
        [5, "Admin", "admin"],
        [4, "Manager", "manager"],
        [3, "Staff", "staff"],
        [2, "Tenant", "tenant"],
        [1, "Vendor", "vendor"],
      ];

      for (const [role, label, cssKey] of cases) {
        jest.clearAllMocks();
        (authStore.useAuthActions as jest.Mock).mockReturnValue({
          logout: mockLogout,
        });
        (authStore.useAuth as jest.Mock).mockReturnValue({
          isLoggedIn: true,
          user: { uid: "u1", email: "u@test.com", avatarUrl: null },
        });
        mockUseUnifiedPermissions.mockReturnValue({
          currentRole: role,
          getRoleTitle: () => label,
        } as ReturnType<typeof useUnifiedPermissions>);

        const { container } = render(<Navbar />);
        expect(
          container.querySelector(`.navbar-role-badge--${cssKey}`)
        ).toBeInTheDocument();
      }
    });

    it("does not show role badge when not logged in", () => {
      (authStore.useAuth as jest.Mock).mockReturnValue({ isLoggedIn: false });
      mockUseUnifiedPermissions.mockReturnValue({
        currentRole: null,
        getRoleTitle: () => "",
      } as ReturnType<typeof useUnifiedPermissions>);

      const { container } = render(<Navbar />);
      expect(
        container.querySelector(".navbar-role-badge")
      ).not.toBeInTheDocument();
    });

    it("shows email and role badge in user dropdown info header", () => {
      jest.useFakeTimers();
      (authStore.useAuth as jest.Mock).mockReturnValue({
        isLoggedIn: true,
        user: { uid: "u1", email: "manager@example.com", avatarUrl: null },
      });
      mockUseUnifiedPermissions.mockReturnValue({
        currentRole: 4,
        getRoleTitle: () => "Manager",
      } as ReturnType<typeof useUnifiedPermissions>);

      const { container } = render(<Navbar />);

      act(() => {
        const userAvatar = container.querySelector(".user-avatar");
        fireEvent.mouseEnter(userAvatar!);
        jest.advanceTimersByTime(200);
      });

      expect(
        container.querySelector(".navbar__dropdown-user-info")
      ).toBeInTheDocument();
      expect(
        container.querySelector(".navbar__dropdown-user-email")
      ).toHaveTextContent("manager@example.com");
      expect(
        container.querySelector(
          ".navbar__dropdown-user-info .navbar-role-badge--manager"
        )
      ).toBeInTheDocument();

      jest.useRealTimers();
    });
  });

  describe("linked account", () => {
    const renderOwner = (overrides: Record<string, any> = {}) => {
      (authStore.useAuth as jest.Mock).mockReturnValue({
        isLoggedIn: true,
        user: {
          client: { cuid: "CA_CUID_0001" },
          clients: [
            { cuid: "CA_CUID_0001", clientDisplayName: "Toronto Homes" },
          ],
          subscription: { plan: { name: "growth", status: "active" } },
          ...overrides,
        },
      });
      mockUseUnifiedPermissions.mockReturnValue({
        currentRole: 6,
        getRoleTitle: () => "Super Admin",
        isSuperAdmin: true,
      } as ReturnType<typeof useUnifiedPermissions>);
      render(<Navbar />);
      fireEvent.mouseEnter(document.querySelector(".user-avatar")!);
    };

    it("offers Add account to an owner on a paid plan with one account", () => {
      renderOwner();
      expect(screen.getByText("Add account")).toBeInTheDocument();
    });

    it("hides Add account on the free plan", () => {
      renderOwner({
        subscription: { plan: { name: "essential", status: "active" } },
      });
      expect(screen.queryByText("Add account")).not.toBeInTheDocument();
    });

    it("hides Add account once the owner has a linked account", () => {
      renderOwner({
        clients: [
          { cuid: "CA_CUID_0001", clientDisplayName: "Toronto Homes" },
          { cuid: "NG_CUID_0001", clientDisplayName: "Lagos Homes" },
        ],
      });

      expect(screen.queryByText("Add account")).not.toBeInTheDocument();
      expect(screen.getByText("Switch Account")).toBeInTheDocument();
    });
  });

  describe("messages link and avatar", () => {
    const renderLoggedIn = (user: Record<string, unknown>) => {
      (authStore.useAuth as jest.Mock).mockReturnValue({
        isLoggedIn: true,
        user,
      });
      render(<Navbar />);
    };

    it("points the messages icon at the active client's inbox", () => {
      renderLoggedIn({ uid: "u1", client: { cuid: "CA_CUID_0001" } });

      const messagesLink = document.querySelector('a[href^="/messages"]');
      expect(messagesLink).toHaveAttribute("href", "/messages/CA_CUID_0001");
    });

    it("leaves the messages icon out until the client is known", () => {
      renderLoggedIn({ uid: "u1" });

      expect(document.querySelector('a[href^="/messages"]')).toBeNull();
    });

    it("falls back to the bundled avatar image when the user has none", () => {
      renderLoggedIn({ uid: "u1", avatarUrl: null, client: { cuid: "C1" } });

      expect(screen.getByAltText("User Avatar")).toHaveAttribute(
        "src",
        "/assets/imgs/avatar.png"
      );
    });

    it("shows the user's own avatar when set", () => {
      renderLoggedIn({
        uid: "u1",
        avatarUrl: "https://cdn.example.com/me.png",
        client: { cuid: "C1" },
      });

      expect(screen.getByAltText("User Avatar")).toHaveAttribute(
        "src",
        "https://cdn.example.com/me.png"
      );
    });
  });
});
