import React from "react";
import { UserRole } from "@utils/permissions";
import { render, screen } from "@testing-library/react";
import { StaffAccessGuard } from "@components/guards/StaffAccessGuard";

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockPathname = jest.fn(() => "/dashboard");
jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
}));

const mockCanAccess = jest.fn(() => true);
const mockUseUnifiedPermissions = jest.fn();
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => mockUseUnifiedPermissions(),
}));

jest.mock("@components/ForbiddenPage", () => ({
  ForbiddenPage: () => <div data-testid="forbidden-page">Forbidden</div>,
}));

// ── Helpers ──────────────────────────────────────────────────────────────────

function makePermissions(role: UserRole, canAccess = true) {
  return {
    currentRole: role,
    canAccess: jest.fn(() => canAccess),
  };
}

const ChildContent = () => (
  <div data-testid="child-content">Protected Content</div>
);

// ── Tests ────────────────────────────────────────────────────────────────────

describe("StaffAccessGuard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCanAccess.mockReturnValue(true);
  });

  // ── Non-staff roles pass through unconditionally ───────────────────────────

  describe("non-staff roles", () => {
    it.each([
      ["admin", UserRole.ADMIN],
      ["manager", UserRole.MANAGER],
      ["tenant", UserRole.TENANT],
      ["vendor", UserRole.VENDOR],
      ["super_admin", UserRole.SUPER_ADMIN],
    ])("renders children for %s role regardless of path", (_label, role) => {
      mockUseUnifiedPermissions.mockReturnValue(makePermissions(role, false));
      mockPathname.mockReturnValue("/dashboard");

      render(
        <StaffAccessGuard>
          <ChildContent />
        </StaffAccessGuard>
      );

      expect(screen.getByTestId("child-content")).toBeInTheDocument();
      expect(screen.queryByTestId("forbidden-page")).not.toBeInTheDocument();
    });
  });

  // ── Staff role: unmapped paths pass through ────────────────────────────────

  describe("staff on unmapped paths", () => {
    beforeEach(() => {
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions(UserRole.STAFF, false)
      );
    });

    it.each([
      "/profile/user-123",
      "/notifications",
      "/subscription/onboarding",
      "/profile/user-123/edit",
    ])("renders children for unmapped path: %s", (path) => {
      mockPathname.mockReturnValue(path);

      render(
        <StaffAccessGuard>
          <ChildContent />
        </StaffAccessGuard>
      );

      expect(screen.getByTestId("child-content")).toBeInTheDocument();
      expect(screen.queryByTestId("forbidden-page")).not.toBeInTheDocument();
    });
  });

  // ── Staff role: mapped paths with access ──────────────────────────────────

  describe("staff on mapped paths with access granted", () => {
    beforeEach(() => {
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions(UserRole.STAFF, true)
      );
    });

    it.each([
      "/dashboard",
      "/properties/client-abc",
      "/leases/client-abc",
      "/service_requests/client-abc",
      "/visitor_requests/client-abc",
      "/payments/client-abc",
      "/users/client-abc/tenants",
      "/users/client-abc/vendors",
      "/users/client-abc/staff",
      "/client/client-abc/account_settings",
    ])("renders children when canAccess returns true for: %s", (path) => {
      mockPathname.mockReturnValue(path);

      render(
        <StaffAccessGuard>
          <ChildContent />
        </StaffAccessGuard>
      );

      expect(screen.getByTestId("child-content")).toBeInTheDocument();
      expect(screen.queryByTestId("forbidden-page")).not.toBeInTheDocument();
    });
  });

  // ── Staff role: mapped paths without access ───────────────────────────────

  describe("staff on mapped paths without access", () => {
    beforeEach(() => {
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions(UserRole.STAFF, false)
      );
    });

    it.each([
      "/dashboard",
      "/properties/client-abc",
      "/leases/client-abc",
      "/service_requests/client-abc",
      "/visitor_requests/client-abc",
      "/payments/client-abc",
      "/users/client-abc/tenants",
      "/users/client-abc/vendors",
      "/users/client-abc/staff",
      "/users/client-abc/add-users",
    ])("renders ForbiddenPage when canAccess returns false for: %s", (path) => {
      mockPathname.mockReturnValue(path);

      render(
        <StaffAccessGuard>
          <ChildContent />
        </StaffAccessGuard>
      );

      expect(screen.getByTestId("forbidden-page")).toBeInTheDocument();
      expect(screen.queryByTestId("child-content")).not.toBeInTheDocument();
    });

    it("calls canAccess with the correct navigation key for /properties/", () => {
      mockPathname.mockReturnValue("/properties/client-abc/prop-123");
      const permissions = makePermissions(UserRole.STAFF, false);
      mockUseUnifiedPermissions.mockReturnValue(permissions);

      render(
        <StaffAccessGuard>
          <ChildContent />
        </StaffAccessGuard>
      );

      expect(permissions.canAccess).toHaveBeenCalledWith("properties");
    });

    it("calls canAccess with the correct navigation key for /users/.../tenants", () => {
      mockPathname.mockReturnValue("/users/client-abc/tenants/user-xyz");
      const permissions = makePermissions(UserRole.STAFF, false);
      mockUseUnifiedPermissions.mockReturnValue(permissions);

      render(
        <StaffAccessGuard>
          <ChildContent />
        </StaffAccessGuard>
      );

      expect(permissions.canAccess).toHaveBeenCalledWith("users.tenants");
    });
  });
});
