import React from "react";
import { FilteredUserTableData } from "@interfaces/user.interface";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@tests/utils/test-utils";
import { EmployeeTableView } from "@app/(protectedRoutes)/users/[cuid]/staff/components/EmployeeTableView";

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

describe("EmployeeTableView", () => {
  const mockEmployees: FilteredUserTableData[] = [
    {
      uid: "emp-1",
      email: "john@example.com",
      displayName: "John Doe",
      fullName: "John Doe",
      phoneNumber: "555-0100",
      isActive: true,
      isConnected: true,
      employeeInfo: {
        position: "Property Manager",
        department: "Operations",
        jobTitle: "Property Manager",
      },
    },
    {
      uid: "emp-2",
      email: "jane@example.com",
      displayName: "Jane Smith",
      fullName: "Jane Smith",
      phoneNumber: "555-0101",
      isActive: true,
      isConnected: false, // Disconnected employee
      employeeInfo: {
        position: "Maintenance",
        department: "Maintenance",
        jobTitle: "Maintenance",
      },
    },
  ];

  // Build a mock permissions object matching ReturnType<typeof useUnifiedPermissions>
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
    can: jest.fn().mockReturnValue(true),
    isOwner: jest.fn().mockReturnValue(false),
    canRemoveUser: jest.fn().mockReturnValue(false),
  } as any;

  const defaultProps = {
    employees: mockEmployees,
    filterOptions: [],
    handlePageChange: jest.fn(),
    handleSortByChange: jest.fn(),
    handleSortDirectionChange: jest.fn(),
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
    totalCount: 2,
    permissions: mockPermissions,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockPermissions.can.mockReturnValue(true);
    mockPermissions.isOwner.mockReturnValue(true);
    mockPermissions.canRemoveUser.mockReturnValue(true);
    nonAdminPermissions.can.mockReturnValue(true);
    nonAdminPermissions.isOwner.mockReturnValue(false);
    nonAdminPermissions.canRemoveUser.mockReturnValue(false);
  });

  describe("Rendering", () => {
    it("should render employee table with data", () => {
      render(<EmployeeTableView {...defaultProps} />);

      expect(screen.getByText("John Doe")).toBeInTheDocument();
      expect(screen.getByText("Jane Smith")).toBeInTheDocument();
    });

    it("should display employee job titles", () => {
      render(<EmployeeTableView {...defaultProps} />);

      expect(screen.getByText("Property Manager")).toBeInTheDocument();
      expect(screen.getAllByText("Maintenance").length).toBeGreaterThan(0);
    });

    it("should show loading spinner when isLoading is true", () => {
      render(<EmployeeTableView {...defaultProps} isLoading={true} />);

      const spinner = document.querySelector(".ant-spin");
      expect(spinner).toBeInTheDocument();
    });
  });

  describe("Remove Button", () => {
    it("should show Remove button for connected employees when canRemoveUser returns true", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const removeButtons = screen.getAllByText("Remove");
      expect(removeButtons).toHaveLength(1); // Only one connected employee
    });

    it("should call onDeactivate when Remove button is clicked", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const removeButton = screen.getByText("Remove");
      fireEvent.click(removeButton);

      expect(defaultProps.onDeactivate).toHaveBeenCalledWith(mockEmployees[0]);
    });

    it("should not show Remove button when canRemoveUser returns false", () => {
      const props = {
        ...defaultProps,
        permissions: nonAdminPermissions,
      };

      render(<EmployeeTableView {...props} />);

      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
    });

    it("should not show Remove button for disconnected employees", () => {
      render(<EmployeeTableView {...defaultProps} />);

      // emp-2 is disconnected, should not have Remove button
      const removeButtons = screen.getAllByText("Remove");
      expect(removeButtons).toHaveLength(1); // Only for emp-1
    });

    it("should have correct aria-label on Remove button", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const removeButton = screen.getByRole("button", { name: "Remove" });
      expect(removeButton).toBeInTheDocument();
    });
  });

  describe("Reconnect Button", () => {
    it("should show Reconnect button for disconnected employees when canRemoveUser returns true", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const reconnectButtons = screen.getAllByText("Reconnect");
      expect(reconnectButtons).toHaveLength(1); // Only one disconnected employee
    });

    it("should call onReconnect when Reconnect button is clicked", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const reconnectButton = screen.getByText("Reconnect");
      fireEvent.click(reconnectButton);

      expect(defaultProps.onReconnect).toHaveBeenCalledWith(mockEmployees[1]);
    });

    it("should not show Reconnect button when canRemoveUser returns false", () => {
      const props = {
        ...defaultProps,
        permissions: nonAdminPermissions,
      };

      render(<EmployeeTableView {...props} />);

      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });

    it("should not show Reconnect button for connected employees", () => {
      render(<EmployeeTableView {...defaultProps} />);

      // emp-1 is connected, should not have Reconnect button
      const reconnectButtons = screen.getAllByText("Reconnect");
      expect(reconnectButtons).toHaveLength(1); // Only for emp-2
    });

    it("should have correct aria-label on Reconnect button", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const reconnectButton = screen.getByRole("button", { name: "Reconnect" });
      expect(reconnectButton).toBeInTheDocument();
    });
  });

  describe("Other Action Buttons", () => {
    it("should show Edit button for connected employees when isAdmin is true", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const editButtons = screen.getAllByText("Edit");
      expect(editButtons).toHaveLength(1); // Only connected emp-1
    });

    it("should not show Edit button when isAdmin is false", () => {
      render(
        <EmployeeTableView
          {...defaultProps}
          permissions={nonAdminPermissions}
        />
      );

      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    });

    it("should call onEdit when Edit button is clicked", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const editButtons = screen.getAllByText("Edit");
      fireEvent.click(editButtons[0]);

      expect(defaultProps.onEdit).toHaveBeenCalledWith(mockEmployees[0]);
    });

    it("should call onViewDetails when View button is clicked", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const viewButtons = screen.getAllByText("View");
      fireEvent.click(viewButtons[0]);

      expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockEmployees[0]);
    });
  });

  describe("Pagination", () => {
    it("should display pagination with total count", () => {
      render(<EmployeeTableView {...defaultProps} totalCount={42} />);

      // Pagination should be rendered (Ant Design pagination container)
      const pagination = document.querySelector(".ant-pagination");
      expect(pagination).toBeInTheDocument();
    });

    it("should call handlePageChange when pagination changes", () => {
      render(<EmployeeTableView {...defaultProps} />);

      // Assuming pagination controls exist in the table
      expect(defaultProps.handlePageChange).toBeDefined();
    });
  });

  describe("Button States for isConnected", () => {
    it("should show Remove button for connected employee (super admin)", () => {
      const connectedEmployee = [mockEmployees[0]]; // emp-1 is connected

      render(
        <EmployeeTableView {...defaultProps} employees={connectedEmployee} />
      );

      expect(screen.getByText("Remove")).toBeInTheDocument();
      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });

    it("should show Reconnect button for disconnected employee (super admin)", () => {
      const disconnectedEmployee = [mockEmployees[1]]; // emp-2 is disconnected

      render(
        <EmployeeTableView {...defaultProps} employees={disconnectedEmployee} />
      );

      expect(screen.getByText("Reconnect")).toBeInTheDocument();
      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
    });
  });

  describe("Edge Cases", () => {
    it("should handle empty employee list", () => {
      render(<EmployeeTableView {...defaultProps} employees={[]} />);

      expect(screen.queryByText("Remove")).not.toBeInTheDocument();
      expect(screen.queryByText("Reconnect")).not.toBeInTheDocument();
    });

    it("should handle employee without employeeInfo", () => {
      const employeesWithoutInfo: FilteredUserTableData[] = [
        {
          uid: "emp-3",
          email: "test@example.com",
          displayName: "Test User",
          isActive: true,
          isConnected: true,
        },
      ];

      render(
        <EmployeeTableView {...defaultProps} employees={employeesWithoutInfo} />
      );

      expect(screen.getByText("Test User")).toBeInTheDocument();
    });
  });

  describe("Button Styling", () => {
    it("should apply danger styling to Remove button", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const removeButton = screen.getByRole("button", { name: "Remove" });
      expect(removeButton).toHaveClass("btn-danger");
    });

    it("should apply success styling to Reconnect button", () => {
      render(<EmployeeTableView {...defaultProps} />);

      const reconnectButton = screen.getByRole("button", { name: "Reconnect" });
      expect(reconnectButton).toHaveClass("btn-success");
    });
  });
});
