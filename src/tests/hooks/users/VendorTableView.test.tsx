import React from "react";
import { FilteredUserTableData } from "@interfaces/user.interface";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@tests/utils/test-utils";
import { VendorTableView } from "@app/(protectedRoutes)/users/[cuid]/vendors/components/VendorTableView";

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
    isOwner: jest.fn().mockReturnValue(false),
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
  })),
}));

describe("VendorTableView", () => {
  const mockVendors: FilteredUserTableData[] = [
    {
      uid: "vendor-1",
      email: "vendor1@example.com",
      displayName: "ACME Plumbing",
      fullName: "John Vendor",
      phoneNumber: "555-0300",
      isActive: true,
      isConnected: true,
      vendorInfo: {
        vuid: "vendor-1",
        companyName: "ACME Plumbing",
        serviceType: "plumbing",
        rating: 4.5,
      },
    },
    {
      uid: "vendor-2",
      email: "vendor2@example.com",
      displayName: "Elite HVAC",
      fullName: "Jane Contractor",
      phoneNumber: "555-0301",
      isActive: true,
      isConnected: false, // Disconnected vendor
      vendorInfo: {
        vuid: "vendor-2",
        companyName: "Elite HVAC",
        serviceType: "hvac",
        rating: 4.8,
      },
    },
    {
      uid: "vendor-3",
      email: "vendor3@example.com",
      displayName: "Best Electrical",
      fullName: "Bob Electrician",
      phoneNumber: "555-0302",
      isActive: true,
      isConnected: true,
      vendorInfo: {
        vuid: "vendor-3",
        companyName: "Best Electrical",
        serviceType: "electrical",
        rating: 4.2,
        linkedVendorUid: "vendor-1",
      },
    },
  ];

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
    isOwner: jest.fn().mockReturnValue(false),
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

  // Non-admin: can view and message, cannot edit or remove
  const nonAdminPermissions = {
    ...mockPermissions,
    isSuperAdmin: false,
    isAdmin: false,
    isStaff: true,
    canRemoveUser: jest.fn().mockReturnValue(false),
    can: jest.fn().mockReturnValue(true),
  } as any;

  const defaultProps = {
    vendors: mockVendors,
    filterOptions: [],
    handlePageChange: jest.fn(),
    handleSortByChange: jest.fn(),
    handleSortDirectionChange: jest.fn(),
    handleSearch: jest.fn(),
    isLoading: false,
    onEdit: jest.fn(),
    onDeactivate: jest.fn(),
    onReconnect: jest.fn(),
    onViewDetails: jest.fn(),
    pagination: {
      page: 1,
      limit: 10,
      sort: "desc" as const,
    },
    totalCount: 3,
    permissions: mockPermissions,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockPermissions.canRemoveUser.mockReturnValue(true);
    nonAdminPermissions.canRemoveUser.mockReturnValue(false);
  });

  describe("Rendering", () => {
    it("should render vendor table with data", () => {
      render(<VendorTableView {...defaultProps} />);

      expect(screen.getByText("ACME Plumbing")).toBeInTheDocument();
      expect(screen.getByText("Elite HVAC")).toBeInTheDocument();
      expect(screen.getByText("Best Electrical")).toBeInTheDocument();
    });

    it("should handle vendor without vendorInfo", () => {
      const vendorsWithoutInfo: FilteredUserTableData[] = [
        {
          uid: "vendor-4",
          email: "test@example.com",
          displayName: "Test Vendor",
          isActive: true,
          isConnected: true,
        },
      ];

      render(
        <VendorTableView {...defaultProps} vendors={vendorsWithoutInfo} />
      );

      expect(screen.getAllByText("Test Vendor").length).toBeGreaterThan(0);
    });
  });

  describe("Remove Button", () => {
    it("should show Remove button only for connected vendors when canRemoveUser returns true", () => {
      render(<VendorTableView {...defaultProps} />);

      const removeButtons = screen.getAllByText("Remove");
      expect(removeButtons).toHaveLength(2); // Two connected vendors
    });

    it("should call onDeactivate when Remove button is clicked", () => {
      render(<VendorTableView {...defaultProps} />);

      const removeButtons = screen.getAllByText("Remove");
      fireEvent.click(removeButtons[0]);

      expect(defaultProps.onDeactivate).toHaveBeenCalledWith(mockVendors[0]);
    });

    it("should not show Remove button when canRemoveUser returns false", () => {
      const props = {
        ...defaultProps,
        permissions: nonAdminPermissions,
      };

      render(<VendorTableView {...props} />);

      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
    });
  });

  describe("Reconnect Button", () => {
    it("should show Reconnect button only for disconnected vendors when canRemoveUser returns true", () => {
      render(<VendorTableView {...defaultProps} />);

      const reconnectButtons = screen.getAllByText("Reconnect");
      expect(reconnectButtons).toHaveLength(1); // Only one disconnected vendor
    });

    it("should call onReconnect when Reconnect button is clicked", () => {
      render(<VendorTableView {...defaultProps} />);

      const reconnectButton = screen.getByText("Reconnect");
      fireEvent.click(reconnectButton);

      expect(defaultProps.onReconnect).toHaveBeenCalledWith(mockVendors[1]);
    });

    it("should not show Reconnect button when canRemoveUser returns false", () => {
      const props = {
        ...defaultProps,
        permissions: nonAdminPermissions,
      };

      render(<VendorTableView {...props} />);

      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });
  });

  describe("Edit Button", () => {
    it("should show Edit button for connected vendors when isAdmin is true", () => {
      render(<VendorTableView {...defaultProps} />);

      const editButtons = screen.getAllByText("Edit");
      expect(editButtons).toHaveLength(2); // vendor-1 and vendor-3 are connected
    });

    it("should not show Edit button when isAdmin is false", () => {
      render(
        <VendorTableView {...defaultProps} permissions={nonAdminPermissions} />
      );

      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    });

    it("should call onEdit when Edit button is clicked", () => {
      render(<VendorTableView {...defaultProps} />);

      const editButtons = screen.getAllByText("Edit");
      fireEvent.click(editButtons[0]);

      expect(defaultProps.onEdit).toHaveBeenCalledWith(mockVendors[0]);
    });
  });

  describe("View Button", () => {
    it("should call onViewDetails when View button is clicked", () => {
      render(<VendorTableView {...defaultProps} />);

      const viewButtons = screen.getAllByText("View");
      fireEvent.click(viewButtons[0]);

      expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockVendors[0]);
    });
  });
});
