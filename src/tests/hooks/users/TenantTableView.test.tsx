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
  });

  describe("No Reconnect Button for Tenants", () => {
    it("should NOT show Reconnect button for disconnected tenants (new lease required)", () => {
      render(<TenantTableView {...defaultProps} />);

      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });

    it("should only show View button for disconnected tenants", () => {
      const disconnectedTenant = [mockTenants[1]]; // tenant-2 is disconnected

      render(
        <TenantTableView {...defaultProps} tenants={disconnectedTenant} />
      );

      expect(screen.getByText("View")).toBeInTheDocument();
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

    it("should call onEdit when Edit button is clicked", () => {
      render(<TenantTableView {...defaultProps} />);

      const editButton = screen.getByText("Edit");
      fireEvent.click(editButton);

      expect(defaultProps.onEdit).toHaveBeenCalledWith(mockTenants[0]);
    });
  });

  describe("View Button", () => {
    it("should call onViewDetails when View button is clicked", () => {
      render(<TenantTableView {...defaultProps} />);

      const viewButtons = screen.getAllByText("View");
      fireEvent.click(viewButtons[0]);

      expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockTenants[0]);
    });
  });
});
