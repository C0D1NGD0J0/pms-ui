import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@tests/utils/test-utils";
import { UserEditView } from "@app/(protectedRoutes)/users/[cuid]/user-edit/[uid]/view";

// ── External dependency mocks ─────────────────────────────────────────────

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  useParams: () => ({}),
  usePathname: () => "/",
  useSearchParams: () => ({ get: jest.fn() }),
}));

jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: jest.fn(() => ({
    isAdmin: true,
    isSuperAdmin: false,
    isManager: false,
    isStaff: false,
    isTenant: false,
    isVendor: false,
    isManagerOrAbove: true,
    isStaffOrAbove: true,
    can: jest.fn().mockReturnValue(true),
    canAll: jest.fn().mockReturnValue(true),
    canAny: jest.fn().mockReturnValue(true),
    canAccess: jest.fn().mockReturnValue(true),
    canAccessPage: jest.fn().mockReturnValue(true),
    canEditField: jest.fn().mockReturnValue(true),
    isFieldDisabled: jest.fn().mockReturnValue(false),
    canRemoveUser: jest.fn().mockReturnValue(true),
    canEditUser: jest.fn().mockReturnValue(true),
    canViewUsers: jest.fn().mockReturnValue(true),
    getRoleTitle: jest.fn().mockReturnValue("Admin"),
    getAccessibleNavigation: jest.fn().mockReturnValue([]),
    currentRole: 5,
  })),
}));

jest.mock("@services/users");
jest.mock("@hooks/useNotification", () => ({
  useNotification: jest.fn(() => ({ openNotification: jest.fn() })),
  // NotificationProvider is used by test-utils' AllTheProviders wrapper —
  // must be included so it doesn't resolve to undefined and crash the render.
  NotificationProvider: ({ children }: { children: React.ReactNode }) =>
    children,
}));

jest.mock(
  "@app/(protectedRoutes)/users/[cuid]/user-edit/[uid]/hooks/useVendorEditForm",
  () => ({
    useVendorEditForm: jest.fn(() => ({
      form: {
        values: {
          personalInfo: {
            firstName: "",
            lastName: "",
            email: "",
            phoneNumber: "",
          },
          companyName: "",
          businessType: "",
          yearsInBusiness: 0,
          registrationNumber: "",
          taxId: "",
          address: {
            fullAddress: "",
            street: "",
            streetNumber: "",
            unitNumber: "",
            city: "",
            state: "",
            country: "",
            postCode: "",
          },
          contactPerson: {
            name: "",
            jobTitle: "",
            email: "",
            phone: "",
            department: "",
          },
          servicesOffered: {
            plumbing: false,
            electrical: false,
            hvac: false,
            carpentry: false,
            painting: false,
            landscaping: false,
            cleaning: false,
            roofing: false,
            security: false,
            pestControl: false,
            applianceRepair: false,
            maintenance: false,
            other: false,
          },
          serviceAreas: { baseLocation: "", maxDistance: 25 },
          insuranceInfo: {
            provider: "",
            policyNumber: "",
            expirationDate: null,
            coverageAmount: 0,
          },
        },
        errors: {},
        isTouched: jest.fn().mockReturnValue(false),
        setFieldValue: jest.fn(),
      },
      isLoading: false,
      isError: false,
      isSubmitting: false,
      handleSubmit: jest.fn(),
      // hasFieldErrors is called inside useMemo — must be a function
      hasFieldErrors: jest.fn().mockReturnValue(false),
      SERVICE_OPTIONS: [],
      BUSINESS_TYPE_OPTIONS: [],
      MAX_DISTANCE_OPTIONS: [],
    })),
  })
);

// Mock the hooks that fetch employee data so we can control what they return.
jest.mock(
  "@app/(protectedRoutes)/users/[cuid]/staff/hooks/employeeHooks",
  () => ({
    useGetEmployeeInfo: jest.fn(() => ({
      employee: mockEmployee,
      isLoading: false,
      isError: false,
    })),
  })
);

jest.mock("@tanstack/react-query", () => {
  const actual = jest.requireActual("@tanstack/react-query");
  return {
    ...actual,
    useQuery: jest.fn(() => ({ data: undefined, isLoading: false })),
    useMutation: jest.fn(() => ({
      mutate: jest.fn(),
      isPending: false,
      isSuccess: false,
      isError: false,
    })),
  };
});

// Mock the shared edit form hook — keeps the view test focused on
// access-control and rendering, not form initialisation internals.
jest.mock(
  "@app/(protectedRoutes)/users/shared-hooks/useUserProfileEditForm",
  () => ({
    useUserProfileEditForm: jest.fn(() => ({
      form: {
        values: {
          personalInfo: {
            firstName: "Alice",
            lastName: "Walker",
            email: "alice@example.com",
            phoneNumber: "555-010-1234",
            displayName: "Alice Walker",
            location: "",
            dob: null,
            avatar: { url: "" },
            bio: "",
            headline: "",
          },
          employeeInfo: {
            jobTitle: "manager",
            department: "operations",
            reportsTo: "",
            employeeId: "EMP-042",
            startDate: null,
            permissions: ["properties", "tenants"],
          },
          settings: {
            theme: "light",
            loginType: "password",
            timeZone: "UTC",
            lang: "en",
            notifications: {
              messages: false,
              comments: false,
              announcements: false,
            },
            gdprSettings: {
              dataRetentionPolicy: "standard",
              dataProcessingConsent: false,
            },
          },
          documents: { items: [] },
          vendorInfo: {
            vendorId: "",
            linkedVendorUid: "",
            isLinkedAccount: false,
          },
          policies: {
            tos: { accepted: false },
            marketing: { accepted: false },
          },
        },
        errors: {},
        isTouched: jest.fn().mockReturnValue(false),
        setFieldValue: jest.fn(),
        validate: jest.fn().mockReturnValue({ hasErrors: false }),
      },
      currentRole: "manager",
      pendingRole: null,
      setPendingRole: jest.fn(),
      isSubmitting: false,
      handleSubmit: jest.fn(),
    })),
  })
);

// ── Shared mock data ──────────────────────────────────────────────────────

const mockEmployee = {
  profile: {
    firstName: "Alice",
    lastName: "Walker",
    fullName: "Alice Walker",
    displayName: "Alice Walker",
    email: "alice@example.com",
    phoneNumber: "555-0101",
    about: "",
    uid: "user-alice",
    roles: ["manager"],
    isActive: true,
    userType: "employee" as const,
    avatar: { url: "" },
    contact: { phone: "", email: "" },
  },
  status: "active",
  properties: [],
  tasks: [],
  documents: [],
  employeeInfo: {
    employeeId: "EMP-042",
    hireDate: "2023-01-15",
    tenure: "1 year",
    employmentType: "Full-Time",
    department: "operations",
    position: "manager",
    directManager: "",
    supervisorUid: "",
    skills: [],
    officeInfo: { address: "", city: "", workHours: "" },
    emergencyContact: { name: "", relationship: "", phone: "" },
    stats: {
      propertiesManaged: 0,
      unitsManaged: 0,
      tasksCompleted: 0,
      onTimeRate: "0%",
      rating: "0",
      activeTasks: 0,
    },
    performance: {
      taskCompletionRate: "0%",
      tenantSatisfaction: "0",
      avgOccupancyRate: "0%",
      avgResponseTime: "0h",
    },
    tags: [],
  },
};

// Helper to get the mocked useUnifiedPermissions and override its return value
function mockPermissions(
  overrides: Partial<{ isAdmin: boolean; isSuperAdmin: boolean }>
) {
  const { useUnifiedPermissions } =
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("@hooks/useUnifiedPermissions") as {
      useUnifiedPermissions: jest.Mock;
    };
  useUnifiedPermissions.mockReturnValue({
    isAdmin: true,
    isSuperAdmin: false,
    isManager: false,
    isStaff: false,
    isTenant: false,
    isVendor: false,
    isManagerOrAbove: true,
    isStaffOrAbove: true,
    can: jest.fn().mockReturnValue(true),
    canAll: jest.fn().mockReturnValue(true),
    canAny: jest.fn().mockReturnValue(true),
    canAccess: jest.fn().mockReturnValue(true),
    canAccessPage: jest.fn().mockReturnValue(true),
    canEditField: jest.fn().mockReturnValue(true),
    isFieldDisabled: jest.fn().mockReturnValue(false),
    canRemoveUser: jest.fn().mockReturnValue(true),
    canEditUser: jest.fn().mockReturnValue(true),
    canViewUsers: jest.fn().mockReturnValue(true),
    getRoleTitle: jest.fn().mockReturnValue("Admin"),
    getAccessibleNavigation: jest.fn().mockReturnValue([]),
    currentRole: 5,
    ...overrides,
  });
}

// ── Tests ─────────────────────────────────────────────────────────────────

describe("UserEditView — access control", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPermissions({ isAdmin: true, isSuperAdmin: false });
  });

  it("renders invalid-type message when userType is null", () => {
    render(<UserEditView cuid="c1" uid="u1" userType={null} />);

    expect(screen.getByText(/invalid user type/i)).toBeInTheDocument();
  });

  describe("employee edit — page-level gate", () => {
    it("shows the edit form when user is admin", () => {
      mockPermissions({ isAdmin: true, isSuperAdmin: false });

      render(<UserEditView cuid="c1" uid="u1" userType="employee" />);

      expect(screen.getByText(/edit employee/i)).toBeInTheDocument();
    });

    it("shows ForbiddenPage when user is not admin (manager role)", () => {
      mockPermissions({ isAdmin: false, isSuperAdmin: false });

      render(<UserEditView cuid="c1" uid="u1" userType="employee" />);

      expect(screen.getByText(/access restricted/i)).toBeInTheDocument();
      expect(screen.queryByText(/edit employee/i)).not.toBeInTheDocument();
    });
  });

  describe("employee edit — email field", () => {
    it("renders email field as disabled (read-only) for admin", () => {
      mockPermissions({ isAdmin: true, isSuperAdmin: false });

      render(<UserEditView cuid="c1" uid="u1" userType="employee" />);

      const emailInput = screen.getByDisplayValue("alice@example.com");
      expect(emailInput).toBeDisabled();
    });

    it("renders email field as disabled (read-only) for super-admin too", () => {
      mockPermissions({ isAdmin: true, isSuperAdmin: true });

      render(<UserEditView cuid="c1" uid="u1" userType="employee" />);

      const emailInput = screen.getByDisplayValue("alice@example.com");
      expect(emailInput).toBeDisabled();
    });

    it("shows read-only label on email field", () => {
      render(<UserEditView cuid="c1" uid="u1" userType="employee" />);

      expect(
        screen.getByText(/email address \(read-only\)/i)
      ).toBeInTheDocument();
    });
  });

  describe("employee edit — super-admin only fields", () => {
    it("hides role selector for admin (non-super-admin)", () => {
      mockPermissions({ isAdmin: true, isSuperAdmin: false });

      render(<UserEditView cuid="c1" uid="u1" userType="employee" />);

      // Role selector only appears when allowRoleChange=true (super-admin only)
      expect(
        screen.queryByText(/role determines base access/i)
      ).not.toBeInTheDocument();
    });

    it("shows role selector for super-admin", () => {
      mockPermissions({ isAdmin: true, isSuperAdmin: true });

      render(<UserEditView cuid="c1" uid="u1" userType="employee" />);

      expect(
        screen.queryAllByText(/role determines base access/i).length
      ).toBeGreaterThan(0);
    });

    it("admin sees employeeId field as disabled", () => {
      mockPermissions({ isAdmin: true, isSuperAdmin: false });

      render(<UserEditView cuid="c1" uid="u1" userType="employee" />);

      expect(
        screen.getByRole("textbox", { name: /employee id \(read-only\)/i })
      ).toBeDisabled();
    });

    it("super-admin sees employeeId field as enabled", () => {
      mockPermissions({ isAdmin: true, isSuperAdmin: true });

      render(<UserEditView cuid="c1" uid="u1" userType="employee" />);

      expect(
        screen.getByRole("textbox", { name: /^employee id$/i })
      ).not.toBeDisabled();
    });
  });

  describe("vendor edit — page-level gate", () => {
    it("shows ForbiddenPage when user is not admin", () => {
      mockPermissions({ isAdmin: false, isSuperAdmin: false });

      render(<UserEditView cuid="c1" uid="u1" userType="vendor" />);

      expect(screen.getByText(/access restricted/i)).toBeInTheDocument();
    });
  });

  describe("vendor edit — number inputs", () => {
    const openSection = (label: string) => {
      const trigger = screen
        .getAllByText(label)
        .map((el) => el.closest("button"))
        .find(Boolean) as HTMLButtonElement;
      fireEvent.click(trigger);
    };

    it("renders a zero yearsInBusiness as empty so it can be typed over", () => {
      render(<UserEditView cuid="c1" uid="u1" userType="vendor" />);
      openSection("Company Information");

      const input = document.getElementById(
        "yearsInBusiness"
      ) as HTMLInputElement;
      expect(input).toBeInTheDocument();
      expect(input.value).toBe("");
    });

    it("renders a zero coverageAmount as empty so it can be typed over", () => {
      render(<UserEditView cuid="c1" uid="u1" userType="vendor" />);
      openSection("Insurance Information");

      const input = document.getElementById(
        "coverageAmount"
      ) as HTMLInputElement;
      expect(input).toBeInTheDocument();
      expect(input.value).toBe("");
    });
  });
});
