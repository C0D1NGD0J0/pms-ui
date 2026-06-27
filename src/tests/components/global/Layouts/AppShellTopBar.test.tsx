import * as authStore from "@store/auth.store";
import * as logoutHook from "@hooks/useLogout";
import { render } from "@tests/utils/test-utils";
import * as shellModeHook from "@hooks/useShellMode";
import { fireEvent, screen } from "@testing-library/react";
import * as sseStore from "@src/store/sseNotification.store";
import * as permissionsHook from "@hooks/useUnifiedPermissions";
import { AppShellTopBar } from "@components/Layouts/AppShellTopBar";

jest.mock("@store/auth.store");
jest.mock("@hooks/useShellMode");
jest.mock("@hooks/useLogout");
jest.mock("@hooks/useUnifiedPermissions");
jest.mock("@src/store/sseNotification.store");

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

// Mock NotificationDropdown to avoid pulling in its full dependency tree
jest.mock("@components/Layouts/Navbar/NotificationDropdown", () => {
  const MockDropdown = () => (
    <div data-testid="notification-dropdown">Notifications</div>
  );
  MockDropdown.displayName = "MockNotificationDropdown";
  return MockDropdown;
});

const mockLogout = jest.fn();
const mockSetShellMode = jest.fn();

const mockUser = {
  uid: "user-123",
  email: "tenant@example.com",
  avatarUrl: "https://example.com/avatar.jpg",
  client: {
    cuid: "cuid-abc",
    clientDisplayName: "Test Property Co",
  },
};

describe("AppShellTopBar Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    (authStore.useAuth as jest.Mock).mockReturnValue({
      user: mockUser,
      isLoggedIn: true,
    });

    (shellModeHook.useShellMode as jest.Mock).mockReturnValue({
      shellMode: "app",
      isAppShell: true,
      setShellMode: mockSetShellMode,
      toggleShellMode: jest.fn(),
    });

    (logoutHook.useLogout as jest.Mock).mockReturnValue(mockLogout);

    (permissionsHook.useUnifiedPermissions as jest.Mock).mockReturnValue({
      isTenant: true,
      isVendor: false,
      isAdmin: false,
    });

    (sseStore.useSSENotifications as jest.Mock).mockReturnValue({
      notifications: [],
      announcements: [],
      isConnected: true,
      isConnecting: false,
      hasError: false,
    });

    (sseStore.useSSENotificationActions as jest.Mock).mockReturnValue({
      initializeConnection: jest.fn(),
      markAsRead: jest.fn(),
      markAllAsRead: jest.fn(),
      reconnect: jest.fn(),
      disconnectStreams: jest.fn(),
    });
  });

  it("renders logo image", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    const logo = screen.getByAltText("Test Property Co");
    expect(logo).toBeInTheDocument();
    expect(logo).toHaveAttribute("src", "/assets/imgs/logo-compact-dark.svg");
  });

  it("renders notification bell", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    const bellBtn = screen.getByLabelText("Notifications");
    expect(bellBtn).toBeInTheDocument();
  });

  it("shows unread badge when there are unread notifications", () => {
    (sseStore.useSSENotifications as jest.Mock).mockReturnValue({
      notifications: [{ id: "1", isRead: false, type: "message" }],
      announcements: [],
      isConnected: true,
      isConnecting: false,
      hasError: false,
    });

    const { container } = render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    const badge = container.querySelector(".notification-badge");
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent("1");
  });

  it("does not show badge when all notifications are read", () => {
    (sseStore.useSSENotifications as jest.Mock).mockReturnValue({
      notifications: [{ id: "1", isRead: true, type: "message" }],
      announcements: [],
      isConnected: true,
      isConnecting: false,
      hasError: false,
    });

    const { container } = render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    const badge = container.querySelector(".notification-badge");
    expect(badge).not.toBeInTheDocument();
  });

  it("renders user avatar", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    const avatarBtn = screen.getByLabelText("User menu");
    expect(avatarBtn).toBeInTheDocument();

    const avatarImg = avatarBtn.querySelector("img");
    expect(avatarImg).toHaveAttribute("src", "https://example.com/avatar.jpg");
  });

  it("avatar falls back to default on error", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    const avatarImg = screen
      .getByLabelText("User menu")
      .querySelector("img")!;

    fireEvent.error(avatarImg);

    expect(avatarImg.src).toContain("/assets/imgs/avatar.png");
  });

  it("uses fallback avatar when user has no avatarUrl", () => {
    (authStore.useAuth as jest.Mock).mockReturnValue({
      user: { ...mockUser, avatarUrl: null },
      isLoggedIn: true,
    });

    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    const avatarImg = screen
      .getByLabelText("User menu")
      .querySelector("img")!;

    expect(avatarImg).toHaveAttribute("src", "/assets/imgs/avatar.png");
  });

  it("shows user dropdown with Profile link", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    // Open user dropdown
    fireEvent.click(screen.getByLabelText("User menu"));

    expect(screen.getByText("Profile")).toBeInTheDocument();
  });

  it("shows user dropdown with Switch to Web View", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    fireEvent.click(screen.getByLabelText("User menu"));

    expect(screen.getByText("Switch to Web View")).toBeInTheDocument();
  });

  it("shows user dropdown with Logout", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    fireEvent.click(screen.getByLabelText("User menu"));

    expect(screen.getByText("Logout")).toBeInTheDocument();
  });

  it("shows user email in dropdown", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    fireEvent.click(screen.getByLabelText("User menu"));

    expect(screen.getByText("tenant@example.com")).toBeInTheDocument();
  });

  it("builds correct tenant profile href", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    fireEvent.click(screen.getByLabelText("User menu"));

    const profileLink = screen.getByText("Profile").closest("a");
    expect(profileLink).toHaveAttribute(
      "href",
      "/tenants/cuid-abc/user-123/profile",
    );
  });

  it("builds correct vendor profile href", () => {
    (permissionsHook.useUnifiedPermissions as jest.Mock).mockReturnValue({
      isTenant: false,
      isVendor: true,
      isAdmin: false,
    });

    (authStore.useAuth as jest.Mock).mockReturnValue({
      user: {
        ...mockUser,
        vendorInfo: { vuid: "vendor-456", isPrimaryVendor: true },
      },
      isLoggedIn: true,
    });

    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    fireEvent.click(screen.getByLabelText("User menu"));

    const profileLink = screen.getByText("Profile").closest("a");
    expect(profileLink).toHaveAttribute(
      "href",
      "/vendors/cuid-abc/vendor-456/profile",
    );
  });

  it("calls logout when Logout clicked", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    fireEvent.click(screen.getByLabelText("User menu"));
    fireEvent.click(screen.getByText("Logout"));

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it("calls setShellMode when Switch to Web View clicked", () => {
    render(<AppShellTopBar />, { withAuth: false, withEvents: false });

    fireEvent.click(screen.getByLabelText("User menu"));

    const switchLink = screen.getByText("Switch to Web View").closest("a");
    fireEvent.click(switchLink!);

    expect(mockSetShellMode).toHaveBeenCalledWith("web");
  });
});
