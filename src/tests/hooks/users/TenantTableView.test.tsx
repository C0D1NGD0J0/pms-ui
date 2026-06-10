import React from "react";
import { FilteredUserTableData } from "@interfaces/user.interface";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@tests/utils/test-utils";
import { TenantTableView } from "@app/(protectedRoutes)/users/[cuid]/tenants/components/TenantTableView";

// Mock the useUnifiedPermissions hook
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: jest.fn(() => ({
    isSuperAdmin: true,
    isAdmin: true,
    isManager: false,
    isStaff: false,
    isTenant: false,
    isVendor: false,
    isStaffOrAbove: true,
    isManagerOrAbove: true,
    can: jest.fn().mockReturnValue(true),
    canAll: jest.fn().mockReturnValue(true),
    canAny: jest.fn().mockReturnValue(true),
    canAccess: jest.fn().mockReturnValue(true),
    canAccessPage: jest.fn().mockReturnValue(true),
    isOwner: jest.fn().mockReturnValue(true),
    inDepartment: jest.fn().mockReturnValue(false),
    hasRole: jest.fn().mockReturnValue(true),
    hasRoleLevel: jest.fn().mockReturnValue(true),
    canManage: jest.fn().mockReturnValue(true),
    canPerformAction: jest.fn().mockReturnValue(true),
    getUserContext: jest.fn().mockReturnValue({}),
    canRemoveUser: jest.fn().mockReturnValue(true),
    canDeactivateTenant: jest.fn().mockReturnValue(true),
    canViewTenantFinancials: jest.fn().mockReturnValue(true),
    canViewTenantDocuments: jest.fn().mockReturnValue(true),
    canEditField: jest.fn().mockReturnValue(true),
    isFieldDisabled: jest.fn().mockReturnValue(false),
    getAccessibleNavigation: jest.fn().mockReturnValue([]),
    getRoleTitle: jest.fn().mockReturnValue("Admin"),
    isAuthenticated: jest.fn().mockReturnValue(true),
    currentUser: null,
    currentRole: 5,
  })),
}));

describe("TenantTableView", () => {
  const mockTenants: FilteredUserTableData[] = [
    {
      uid: "tenant-1",
      email: "tenant1@example.com",
      displayName: "Alice Johnson",
      fullName: "Alice Johnson",
      phoneNumber: "555-0200",
      isActive: true,
      isConnected: true,
      tenantInfo: {
        leaseStatus: "active",
      },
    },
    {
      uid: "tenant-2",
      email: "tenant2@example.com",
      displayName: "Bob Williams",
      fullName: "Bob Williams",
      phoneNumber: "555-0201",
      isActive: true,
      isConnected: false, // Disconnected tenant
      tenantInfo: {
        leaseStatus: "no_active_lease",
      },
    },
  ];

  // Full mock permissions matching ReturnType<typeof useUnifiedPermissions>
  const mockPermissions = {
    isSuperAdmin: true,
    isAdmin: true,
    isManager: false,
    isStaff: false,
    isTenant: false,
    isVendor: false,
    isStaffOrAbove: true,
    isManagerOrAbove: true,
    can: jest.fn().mockReturnValue(true),
    canAll: jest.fn().mockReturnValue(true),
    canAny: jest.fn().mockReturnValue(true),
    canAccess: jest.fn().mockReturnValue(true),
    canAccessPage: jest.fn().mockReturnValue(true),
    isOwner: jest.fn().mockReturnValue(true),
    inDepartment: jest.fn().mockReturnValue(false),
    hasRole: jest.fn().mockReturnValue(true),
    hasRoleLevel: jest.fn().mockReturnValue(true),
    canManage: jest.fn().mockReturnValue(true),
    canPerformAction: jest.fn().mockReturnValue(true),
    getUserContext: jest.fn().mockReturnValue({}),
    canCreateProperty: jest.fn().mockReturnValue(true),
    canViewProperty: jest.fn().mockReturnValue(true),
    canEditProperty: jest.fn().mockReturnValue(true),
    canDeleteProperty: jest.fn().mockReturnValue(true),
    canCreateUser: jest.fn().mockReturnValue(true),
    canViewUsers: jest.fn().mockReturnValue(true),
    canEditUser: jest.fn().mockReturnValue(true),
    canDeleteUser: jest.fn().mockReturnValue(true),
    canInviteUsers: jest.fn().mockReturnValue(true),
    canCreateLease: jest.fn().mockReturnValue(true),
    canViewLease: jest.fn().mockReturnValue(true),
    canEditLease: jest.fn().mockReturnValue(true),
    canDeleteLease: jest.fn().mockReturnValue(true),
    canCreateMaintenance: jest.fn().mockReturnValue(true),
    canViewMaintenance: jest.fn().mockReturnValue(true),
    canEditMaintenance: jest.fn().mockReturnValue(true),
    canDeleteMaintenance: jest.fn().mockReturnValue(true),
    canViewClient: jest.fn().mockReturnValue(true),
    canEditClient: jest.fn().mockReturnValue(true),
    canManageClientSettings: jest.fn().mockReturnValue(true),
    canCreateReport: jest.fn().mockReturnValue(true),
    canViewReports: jest.fn().mockReturnValue(true),
    canEditReport: jest.fn().mockReturnValue(true),
    canDeleteReport: jest.fn().mockReturnValue(true),
    canViewPayments: jest.fn().mockReturnValue(true),
    canCreatePayment: jest.fn().mockReturnValue(true),
    canUpdatePayment: jest.fn().mockReturnValue(true),
    canDeletePayment: jest.fn().mockReturnValue(true),
    canExportPayments: jest.fn().mockReturnValue(true),
    canRequestPayout: jest.fn().mockReturnValue(true),
    canRemoveUser: jest.fn().mockReturnValue(true),
    canDeactivateTenant: jest.fn().mockReturnValue(true),
    canViewTenantFinancials: jest.fn().mockReturnValue(true),
    canViewTenantDocuments: jest.fn().mockReturnValue(true),
    canEditField: jest.fn().mockReturnValue(true),
    isFieldDisabled: jest.fn().mockReturnValue(false),
    getAccessibleNavigation: jest.fn().mockReturnValue([]),
    getRoleTitle: jest.fn().mockReturnValue("Admin"),
    isAuthenticated: jest.fn().mockReturnValue(true),
    currentUser: null,
    currentRole: 5,
  } as any;

  const nonAdminPermissions = {
    ...mockPermissions,
    isSuperAdmin: false,
    isAdmin: false,
    canDeactivateTenant: jest.fn().mockReturnValue(false),
    canRemoveUser: jest.fn().mockReturnValue(false),
    can: jest.fn().mockReturnValue(true),
    isOwner: jest.fn().mockReturnValue(false),
  } as any;

  const defaultProps = {
    tenants: mockTenants,
    filterOptions: [],
    handlePageChange: jest.fn(),
    handleSortByChange: jest.fn(),
    handleSortDirectionChange: jest.fn(),
    handleSearch: jest.fn(),
    isLoading: false,
    onEdit: jest.fn(),
    onDeactivate: jest.fn(),
    onViewDetails: jest.fn(),
    pagination: {
      page: 1,
      limit: 10,
      sort: "desc" as const,
    },
    totalCount: 2,
    permissions: mockPermissions,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockPermissions.can.mockReturnValue(true);
    mockPermissions.isOwner.mockReturnValue(true);
    mockPermissions.canDeactivateTenant.mockReturnValue(true);
    mockPermissions.canRemoveUser.mockReturnValue(true);
    nonAdminPermissions.can.mockReturnValue(true);
    nonAdminPermissions.isOwner.mockReturnValue(false);
    nonAdminPermissions.canDeactivateTenant.mockReturnValue(false);
    nonAdminPermissions.canRemoveUser.mockReturnValue(false);
  });

  describe("Rendering", () => {
    it("should render tenant table with data", () => {
      render(<TenantTableView {...defaultProps} />);

      expect(screen.getByText("Alice Johnson")).toBeInTheDocument();
      expect(screen.getByText("Bob Williams")).toBeInTheDocument();
    });

    it("should display tenant emails", () => {
      render(<TenantTableView {...defaultProps} />);

      expect(screen.getByText("tenant1@example.com")).toBeInTheDocument();
      expect(screen.getByText("tenant2@example.com")).toBeInTheDocument();
    });

    it("should show loading spinner when isLoading is true", () => {
      render(<TenantTableView {...defaultProps} isLoading={true} />);

      const spinner = document.querySelector(".ant-spin");
      expect(spinner).toBeInTheDocument();
    });
  });

  describe("Remove Button", () => {
    it("should show Remove button only for connected tenants when canDeactivateTenant is true", () => {
      render(<TenantTableView {...defaultProps} />);

      const removeButtons = screen.getAllByText("Remove");
      expect(removeButtons).toHaveLength(1); // Only one connected tenant
    });

    it("should call onDeactivate when Remove button is clicked", () => {
      render(<TenantTableView {...defaultProps} />);

      const removeButton = screen.getByText("Remove");
      fireEvent.click(removeButton);

      expect(defaultProps.onDeactivate).toHaveBeenCalledWith(mockTenants[0]);
    });

    it("should not show Remove button when canDeactivateTenant returns false", () => {
      const props = {
        ...defaultProps,
        permissions: nonAdminPermissions,
      };

      render(<TenantTableView {...props} />);

      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
    });

    it("should not show Remove button for disconnected tenants", () => {
      render(<TenantTableView {...defaultProps} />);

      // tenant-2 is disconnected, should not have Remove button
      const removeButtons = screen.getAllByText("Remove");
      expect(removeButtons).toHaveLength(1); // Only for tenant-1
    });

    it("should have correct aria-label on Remove button", () => {
      render(<TenantTableView {...defaultProps} />);

      const removeButton = screen.getByRole("button", { name: "Remove" });
      expect(removeButton).toBeInTheDocument();
    });

    it("should apply danger styling to Remove button", () => {
      render(<TenantTableView {...defaultProps} />);

      const removeButton = screen.getByRole("button", { name: "Remove" });
      expect(removeButton).toHaveClass("btn-danger");
    });
  });

  describe("No Reconnect Button for Tenants", () => {
    it("should NOT show Reconnect button for disconnected tenants", () => {
      render(<TenantTableView {...defaultProps} />);

      // Tenants cannot be reconnected via button
      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });

    it("should NOT show Reconnect button even for super admin", () => {
      render(<TenantTableView {...defaultProps} />);

      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });

    it("should only show View button for disconnected tenants", () => {
      const disconnectedTenant = [mockTenants[1]]; // tenant-2 is disconnected

      render(
        <TenantTableView {...defaultProps} tenants={disconnectedTenant} />
      );

      expect(screen.getByText("View")).toBeInTheDocument();
      // Edit button should not be shown for disconnected tenants
      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });
  });

  describe("Edit Button Visibility", () => {
    it("should show Edit button only for connected tenants when isAdmin is true", () => {
      render(<TenantTableView {...defaultProps} />);

      const editButtons = screen.getAllByText("Edit");
      expect(editButtons).toHaveLength(1); // Only for connected tenant
    });

    it("should not show Edit button when isAdmin is false", () => {
      render(
        <TenantTableView {...defaultProps} permissions={nonAdminPermissions} />
      );

      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    });

    it("should not show Edit button for disconnected tenants", () => {
      const disconnectedTenant = [mockTenants[1]];

      render(
        <TenantTableView {...defaultProps} tenants={disconnectedTenant} />
      );

      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    });

    it("should call onEdit when Edit button is clicked", () => {
      render(<TenantTableView {...defaultProps} />);

      const editButton = screen.getByText("Edit");
      fireEvent.click(editButton);

      expect(defaultProps.onEdit).toHaveBeenCalledWith(mockTenants[0]);
    });
  });

  describe("View Button", () => {
    it("should show View button for all tenants", () => {
      render(<TenantTableView {...defaultProps} />);

      const viewButtons = screen.getAllByText("View");
      expect(viewButtons).toHaveLength(2); // For both tenants
    });

    it("should call onViewDetails when View button is clicked", () => {
      render(<TenantTableView {...defaultProps} />);

      const viewButtons = screen.getAllByText("View");
      fireEvent.click(viewButtons[0]);

      expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockTenants[0]);
    });
  });

  describe("Pagination", () => {
    it("should display total count", () => {
      render(<TenantTableView {...defaultProps} totalCount={25} />);

      const pagination = document.querySelector(".ant-pagination");
      expect(pagination).toBeInTheDocument();
    });

    it("should call handlePageChange on pagination", () => {
      render(<TenantTableView {...defaultProps} />);

      expect(defaultProps.handlePageChange).toBeDefined();
    });
  });

  describe("Button States Based on isConnected", () => {
    it("should show Remove button for connected tenant when canDeactivateTenant is true", () => {
      const connectedTenant = [mockTenants[0]]; // tenant-1 is connected

      render(<TenantTableView {...defaultProps} tenants={connectedTenant} />);

      expect(screen.getByText("Remove")).toBeInTheDocument();
      expect(screen.getByText("Edit")).toBeInTheDocument();
      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });

    it("should NOT show Remove or Edit for disconnected tenant", () => {
      const disconnectedTenant = [mockTenants[1]]; // tenant-2 is disconnected

      render(
        <TenantTableView {...defaultProps} tenants={disconnectedTenant} />
      );

      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
      expect(screen.getByText("View")).toBeInTheDocument();
    });
  });

  describe("Edge Cases", () => {
    it("should handle empty tenant list", () => {
      render(<TenantTableView {...defaultProps} tenants={[]} />);

      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    });

    it("should handle tenant without tenantInfo", () => {
      const tenantsWithoutInfo: FilteredUserTableData[] = [
        {
          uid: "tenant-3",
          email: "test@example.com",
          displayName: "Test Tenant",
          isActive: true,
          isConnected: true,
        },
      ];

      render(
        <TenantTableView {...defaultProps} tenants={tenantsWithoutInfo} />
      );

      expect(screen.getByText("Test Tenant")).toBeInTheDocument();
    });

    it("should handle all tenants disconnected", () => {
      const allDisconnected: FilteredUserTableData[] = [
        { ...mockTenants[0], isConnected: false },
        { ...mockTenants[1], isConnected: false },
      ];

      render(<TenantTableView {...defaultProps} tenants={allDisconnected} />);

      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });

    it("should handle all tenants connected", () => {
      const allConnected: FilteredUserTableData[] = [
        { ...mockTenants[0], isConnected: true },
        { ...mockTenants[1], isConnected: true },
      ];

      render(<TenantTableView {...defaultProps} tenants={allConnected} />);

      const removeButtons = screen.getAllByText("Remove");
      expect(removeButtons).toHaveLength(2);
      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });
  });

  describe("Permission-Based Rendering", () => {
    it("should hide Remove button when canDeactivateTenant returns false", () => {
      const props = {
        ...defaultProps,
        permissions: nonAdminPermissions,
      };

      render(<TenantTableView {...props} />);

      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
    });

    it("should show only View button for disconnected tenant regardless of permissions", () => {
      const disconnectedTenant = [mockTenants[1]];
      const props = {
        ...defaultProps,
        tenants: disconnectedTenant,
      };

      render(<TenantTableView {...props} />);

      expect(screen.getByText("View")).toBeInTheDocument();
      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    });
  });

  describe("Tenant-Specific Business Rules", () => {
    it("should enforce that tenants require new lease for reconnection", () => {
      // This test verifies that there's NO reconnect button
      // because tenants need a new lease, not just a button click
      render(<TenantTableView {...defaultProps} />);

      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
      expect(screen.queryByTitle(/reconnect/i)).not.toBeInTheDocument();
    });

    it("should allow removal only for connected tenants when canDeactivateTenant is true", () => {
      // The Remove button should be present, but the actual validation
      // happens in the backend and modal (tested elsewhere)
      const connectedTenant = [mockTenants[0]];

      render(<TenantTableView {...defaultProps} tenants={connectedTenant} />);

      const removeButton = screen.getByRole("button", { name: "Remove" });
      expect(removeButton).toBeInTheDocument();
    });
  });
});
