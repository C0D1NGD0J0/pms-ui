import "@testing-library/jest-dom";
import React from "react";
import { render, screen } from "@testing-library/react";
import type { IClient } from "@interfaces/client.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import { IUnifiedPermissions } from "@interfaces/permission.interface";
import { AccountTabs } from "@app/(protectedRoutes)/client/[cuid]/account_settings/components/AccountTabs";

// ── Mock dependencies ──────────────────────────────────────────────────────
jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => "/client/TEST123/account_settings",
}));

jest.mock("@hooks/useScrollToTop", () => ({
  useScrollToTop: () => ({ scrollToTop: jest.fn() }),
}));

jest.mock("@hooks/useUnifiedPermissions");
jest.mock("@hooks/contexts/EntitlementsContext");

// Mock all the tab sub-components to keep this test focused on tab visibility
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/ProfileTab",
  () => ({
    ProfileTab: () => <div data-testid="profile-tab">ProfileTab</div>,
  })
);
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/CompanyTab",
  () => ({
    CompanyTab: () => <div data-testid="company-tab">CompanyTab</div>,
  })
);
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/PreferencesTab",
  () => ({
    PreferencesTab: () => (
      <div data-testid="preferences-tab">PreferencesTab</div>
    ),
  })
);
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/SubscriptionTab",
  () => ({
    SubscriptionTab: () => (
      <div data-testid="subscription-tab">SubscriptionTab</div>
    ),
  })
);
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/PaymentTab",
  () => ({
    PaymentTab: () => <div data-testid="payment-tab">PaymentTab</div>,
  })
);
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/SMSUsageTab",
  () => ({
    SMSUsageTab: () => <div data-testid="sms-usage-tab">SMSUsageTab</div>,
  })
);
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/AdminUsersTab",
  () => ({
    AdminUsersTab: () => <div data-testid="admin-users-tab">AdminUsersTab</div>,
  })
);
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/TenantFeaturesTab",
  () => ({
    TenantFeaturesTab: () => (
      <div data-testid="tenant-features-tab">TenantFeaturesTab</div>
    ),
  })
);

const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;
const mockUseEntitlements = useEntitlements as jest.MockedFunction<
  typeof useEntitlements
>;

// ── Helper: minimal permissions mock ───────────────────────────────────────
const createMockPermissions = (
  overrides: Partial<IUnifiedPermissions> = {}
): IUnifiedPermissions =>
  ({
    hasRoleLevel: jest.fn(),
    canPerformAction: jest.fn(),
    can: jest.fn(),
    canAccess: jest.fn(),
    canAccessPage: jest.fn(),
    isOwner: jest.fn(),
    inDepartment: jest.fn(),
    hasRole: jest.fn(),
    canAll: jest.fn(),
    canAny: jest.fn(),
    canManage: jest.fn(),
    getUserContext: jest.fn(),
    canCreateProperty: jest.fn(),
    canViewProperty: jest.fn(),
    canEditProperty: jest.fn(),
    canDeleteProperty: jest.fn(),
    canCreateUser: jest.fn(),
    canViewUsers: jest.fn(),
    canEditUser: jest.fn(),
    canDeleteUser: jest.fn(),
    canInviteUsers: jest.fn(),
    canCreateLease: jest.fn(),
    canViewLease: jest.fn(),
    canEditLease: jest.fn(),
    canDeleteLease: jest.fn(),
    canCreateMaintenance: jest.fn(),
    canViewMaintenance: jest.fn(),
    canEditMaintenance: jest.fn(),
    canDeleteMaintenance: jest.fn(),
    canViewClient: jest.fn(),
    canEditClient: jest.fn(),
    canManageClientSettings: jest.fn(),
    canCreateReport: jest.fn(),
    canViewReports: jest.fn(),
    canEditReport: jest.fn(),
    canDeleteReport: jest.fn(),
    canViewPayments: jest.fn(),
    canCreatePayment: jest.fn(),
    canUpdatePayment: jest.fn(),
    canDeletePayment: jest.fn(),
    canExportPayments: jest.fn(),
    canRequestPayout: jest.fn(),
    canRemoveUser: jest.fn(),
    canDeactivateTenant: jest.fn(),
    canViewTenantFinancials: jest.fn(),
    canViewTenantDocuments: jest.fn(),
    canEditField: jest.fn(),
    isFieldDisabled: jest.fn(),
    getAccessibleNavigation: jest.fn(),
    getRoleTitle: jest.fn(),
    isAuthenticated: jest.fn(),
    currentUser: null,
    currentRole: null,
    isSuperAdmin: false,
    isAdmin: false,
    isManager: false,
    isStaff: false,
    isTenant: false,
    isVendor: false,
    isStaffOrAbove: false,
    isManagerOrAbove: false,
    ...overrides,
  }) as IUnifiedPermissions;

// ── Helper: minimal entitlements mock ──────────────────────────────────────
const createMockEntitlements = (
  featureOverrides: Record<string, boolean> = {}
) => ({
  entitlements: featureOverrides,
  limits: { properties: 25, units: 100, seats: 10 },
  usage: { properties: 5, units: 20, seats: 3 },
  status: "active",
  isLoading: false,
  verification: null,
  isAccountLocked: false,
  paymentFlow: null,
  entitlementsLoading: false,
  hasFeature: (feature: string) => featureOverrides[feature] === true,
  canCreate: jest.fn().mockReturnValue(true),
  isLimitReached: jest.fn().mockReturnValue(false),
  getUsageInfo: jest.fn(),
  reportGenerationUsage: null,
  showUpgradeModal: jest.fn(),
});

// ── Shared test data ───────────────────────────────────────────────────────
const mockClientInfo: IClient = {
  cuid: "TEST123",
  displayName: "Test Company",
  accountType: {
    category: "business",
    billingInterval: "monthly",
    isEnterpriseAccount: false,
  },
  dataProcessingConsent: true,
  isVerified: true,
  accountAdmin: {
    id: "admin123",
    email: "admin@test.com",
    profile: {
      firstName: "John",
      lastName: "Doe",
      displayName: "John Doe",
    },
  },
  companyProfile: { contactInfo: {} },
  settings: {
    notificationPreferences: { email: true, sms: false, inApp: true },
    timeZone: "UTC",
    lang: "en",
  },
  clientStats: { totalUsers: 8, totalProperties: 12 },
  id: "client123",
  verifiedBy: "system",
};

const defaultProps = {
  inEditMode: false,
  clientInfo: mockClientInfo,
  activeTab: "profile",
  onTabChange: jest.fn(),
  hasTabErrors: jest.fn().mockReturnValue(false),
};

describe("AccountTabs — SMS Usage tab visibility", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should show SMS Usage tab when user isSuperAdmin AND hasFeature('smsService')", () => {
    mockUseUnifiedPermissions.mockReturnValue(
      createMockPermissions({
        isSuperAdmin: true,
        isAdmin: true,
      })
    );
    mockUseEntitlements.mockReturnValue(
      createMockEntitlements({ smsService: true })
    );

    render(<AccountTabs {...defaultProps} />);

    expect(screen.getByText("SMS Usage")).toBeInTheDocument();
  });

  it("should hide SMS Usage tab when user is NOT SuperAdmin", () => {
    mockUseUnifiedPermissions.mockReturnValue(
      createMockPermissions({
        isSuperAdmin: false,
        isAdmin: true,
      })
    );
    mockUseEntitlements.mockReturnValue(
      createMockEntitlements({ smsService: true })
    );

    render(<AccountTabs {...defaultProps} />);

    expect(screen.queryByText("SMS Usage")).not.toBeInTheDocument();
  });

  it("should hide SMS Usage tab when smsService entitlement is false", () => {
    mockUseUnifiedPermissions.mockReturnValue(
      createMockPermissions({
        isSuperAdmin: true,
        isAdmin: true,
      })
    );
    mockUseEntitlements.mockReturnValue(
      createMockEntitlements({ smsService: false })
    );

    render(<AccountTabs {...defaultProps} />);

    expect(screen.queryByText("SMS Usage")).not.toBeInTheDocument();
  });

  it("should hide SMS Usage tab when smsService entitlement is missing entirely", () => {
    mockUseUnifiedPermissions.mockReturnValue(
      createMockPermissions({
        isSuperAdmin: true,
        isAdmin: true,
      })
    );
    mockUseEntitlements.mockReturnValue(createMockEntitlements({}));

    render(<AccountTabs {...defaultProps} />);

    expect(screen.queryByText("SMS Usage")).not.toBeInTheDocument();
  });

  it("should hide SMS Usage tab when user is a regular staff member", () => {
    mockUseUnifiedPermissions.mockReturnValue(
      createMockPermissions({
        isSuperAdmin: false,
        isAdmin: false,
        isStaff: true,
      })
    );
    mockUseEntitlements.mockReturnValue(
      createMockEntitlements({ smsService: true })
    );

    render(<AccountTabs {...defaultProps} />);

    expect(screen.queryByText("SMS Usage")).not.toBeInTheDocument();
  });

  it("should render SMSUsageTab content when sms-usage is the active tab", () => {
    mockUseUnifiedPermissions.mockReturnValue(
      createMockPermissions({
        isSuperAdmin: true,
        isAdmin: true,
      })
    );
    mockUseEntitlements.mockReturnValue(
      createMockEntitlements({ smsService: true })
    );

    render(<AccountTabs {...defaultProps} activeTab="sms-usage" />);

    expect(screen.getByTestId("sms-usage-tab")).toBeInTheDocument();
  });

  // Verify other tabs still render correctly alongside SMS gating
  it("should always show Profile and Preferences tabs regardless of SMS entitlement", () => {
    mockUseUnifiedPermissions.mockReturnValue(
      createMockPermissions({
        isSuperAdmin: false,
        isAdmin: false,
        isStaff: true,
      })
    );
    mockUseEntitlements.mockReturnValue(createMockEntitlements({}));

    render(<AccountTabs {...defaultProps} />);

    expect(screen.getByText("Profile")).toBeInTheDocument();
    expect(screen.getByText("Preferences")).toBeInTheDocument();
    expect(screen.queryByText("SMS Usage")).not.toBeInTheDocument();
  });
});
