import React from "react";
import { useAuth } from "@store/auth.store";
import { UserRole } from "@utils/permissions";
import { fireEvent, render, screen } from "@testing-library/react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import type { INotification } from "@interfaces/notification.interface";
import NotificationDropdown from "@components/Layouts/Navbar/NotificationDropdown";

const mockPush = jest.fn();

jest.mock("@store/auth.store", () => ({ useAuth: jest.fn() }));
jest.mock("@hooks/useUnifiedPermissions");
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock("next/link", () => {
  const MockLink = ({ children, href, onClick, className }: any) => (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  );
  MockLink.displayName = "MockLink";
  return MockLink;
});

const leaseNotification = (
  overrides: Partial<INotification> = {}
): INotification => ({
  id: "n-1",
  nuid: "nuid-1",
  title: "Renewal request received",
  message: "Jane requested a 12-month renewal",
  type: "lease",
  priority: "medium",
  recipientType: "individual",
  cuid: "cuid-1",
  isRead: true,
  createdAt: new Date().toISOString(),
  metadata: { luid: "luid-1" },
  ...overrides,
});

const renderDropdown = (notification: INotification, role: UserRole) => {
  (useAuth as jest.Mock).mockReturnValue({ user: { uid: "user-7" } });
  (useUnifiedPermissions as jest.Mock).mockReturnValue({ currentRole: role });
  return render(
    <NotificationDropdown
      notifications={[notification]}
      announcements={[]}
      markAsRead={jest.fn()}
      markAllAsRead={jest.fn()}
      isConnected={true}
      isConnecting={false}
      hasError={false}
      reconnect={jest.fn()}
    />
  );
};

describe("NotificationDropdown links", () => {
  beforeEach(() => jest.clearAllMocks());

  it("builds the staff lease link from metadata when actionUrl is missing", () => {
    renderDropdown(leaseNotification(), UserRole.MANAGER);

    expect(screen.getByText("View").closest("a")).toHaveAttribute(
      "href",
      "/leases/cuid-1/luid-1"
    );
    fireEvent.click(screen.getByText("Renewal request received"));
    expect(mockPush).toHaveBeenCalledWith("/leases/cuid-1/luid-1");
  });

  it("sends tenants to their portal lease page", () => {
    renderDropdown(leaseNotification(), UserRole.TENANT);

    expect(screen.getByText("View").closest("a")).toHaveAttribute(
      "href",
      "/tenants/cuid-1/user-7/lease/luid-1"
    );
  });

  it("prefers the notification's own actionUrl", () => {
    renderDropdown(
      leaseNotification({ actionUrl: "/leases/cuid-1/luid-1?tab=documents" }),
      UserRole.MANAGER
    );

    expect(screen.getByText("View").closest("a")).toHaveAttribute(
      "href",
      "/leases/cuid-1/luid-1?tab=documents"
    );
  });

  it("renders no link when nothing can be built", () => {
    renderDropdown(leaseNotification({ metadata: {} }), UserRole.MANAGER);

    expect(screen.queryByText("View")).not.toBeInTheDocument();
  });
});
