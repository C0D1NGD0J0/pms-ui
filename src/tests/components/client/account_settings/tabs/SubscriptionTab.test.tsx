import "@testing-library/jest-dom";
import { IClient } from "@interfaces/client.interface";
import { NotificationProvider } from "@hooks/useNotification";
import { waitFor, render, screen } from "@testing-library/react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { IUnifiedPermissions } from "@interfaces/permission.interface";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useGetSubscriptionPlans } from "@app/(auth)/register/hook/queries/useGetSubscriptionPlans";
import { SubscriptionTab } from "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/SubscriptionTab";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  })),
  usePathname: jest.fn(() => "/"),
  useSearchParams: jest.fn(() => new URLSearchParams()),
}));

jest.mock("@hooks/useUnifiedPermissions");
jest.mock("@app/(auth)/register/hook/queries/useGetSubscriptionPlans");
jest.mock("@hooks/useEntitlementsUsage", () => ({
  useEntitlementsUsage: jest.fn(() => ({
    data: {
      seatInfo: {
        includedSeats: 10,
        additionalSeats: 0,
        totalAllowed: 10,
        additionalSeatPriceCents: 800,
        maxAdditionalSeats: 50,
        availableForPurchase: 50,
      },
    },
  })),
}));

jest.mock("@app/(protectedRoutes)/subscription/hooks/useManageSeats", () => ({
  useManageSeats: jest.fn(() => ({
    mutate: jest.fn(),
    isPending: false,
  })),
}));

jest.mock(
  "@app/(protectedRoutes)/subscription/hooks/useCancelSubscription",
  () => ({
    useCancelSubscription: jest.fn(() => ({
      cancelSubscription: jest.fn(),
      isLoading: false,
    })),
  })
);

jest.mock(
  "@app/(protectedRoutes)/subscription/hooks/useInitSubscriptionPayment",
  () => ({
    useInitSubscriptionPayment: jest.fn(() => ({
      initPayment: jest.fn(),
      isLoading: false,
    })),
    useSubscriptionSync: jest.fn(() => ({
      syncFromStripe: jest.fn(),
      isSyncing: false,
      syncError: null,
    })),
  })
);

const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;
const mockUseGetSubscriptionPlans =
  useGetSubscriptionPlans as jest.MockedFunction<
    typeof useGetSubscriptionPlans
  >;

const renderWithQueryClient = (component: React.ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <NotificationProvider>{component}</NotificationProvider>
    </QueryClientProvider>
  );
};

const createMockPermissions = (
  overrides: Partial<IUnifiedPermissions> = {}
): IUnifiedPermissions => ({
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
  canViewPayments: jest.fn().mockReturnValue(true),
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
  isRootAdmin: false,
  isPendingDeactivation: false,
  isSubscriptionActive: true,
  ...overrides,
});

describe("SubscriptionTab", () => {
  const mockClientInfo: IClient = {
    cuid: "TEST123",
    displayName: "Test Company",
    accountType: {
      category: "business",
      billingInterval: "monthly",
      isEnterpriseAccount: false,
    },
    dataProcessingConsent: true,
    subscription: {
      cuid: "TEST123",
      suid: "suid123",
      planName: "portfolio",
      status: "active",
      billingInterval: "monthly",
      totalMonthlyPrice: 7900,
      currentProperties: 12,
      currentUnits: 50,
      currentSeats: 8,
      nextBillingDate: "2025-02-15",
      paymentMethod: {
        brand: "Visa",
        last4: "4242",
      },
      subscriptionId: "",
      canceledAt: null,
      pendingDowngradeAt: null,
    },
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
    companyProfile: {
      contactInfo: {},
    },
    settings: {
      notificationPreferences: {
        email: true,
        sms: false,
        inApp: true,
      },
      timeZone: "UTC",
      lang: "en",
    },
    clientStats: {
      totalUsers: 8,
      totalProperties: 12,
    },
    id: "client123",
    verifiedBy: "system",
  };

  const mockPlansData = [
    {
      planName: "growth" as const,
      name: "Growth",
      description: "For growing landlords",
      displayOrder: 1,
      isFeatured: false,
      ctaText: "Get Started",
      featureList: ["Up to 5 properties", "2 team members", "Basic reporting"],
      trialDays: 0,
      priceInCents: 2900,
      transactionFeePercent: 0,
      isCustomPricing: false,
      seatPricing: {
        includedSeats: 2,
        additionalSeatPriceCents: 500,
        maxAdditionalSeats: 5,
      },
      limits: {
        maxProperties: 5,
        maxUnits: 20,
        maxVendors: 10,
      },
      pricing: {
        monthly: {
          priceId: "price_growth_monthly",
          priceInCents: 2900,
          displayPrice: "$29",
          lookUpKey: "growth_monthly",
        },
        annual: {
          priceId: "price_growth_annual",
          priceInCents: 27840,
          displayPrice: "$23.20",
          lookUpKey: "growth_annual",
          savings: 20,
        },
      },
    },
    {
      planName: "portfolio" as const,
      name: "Portfolio",
      description: "Most popular choice",
      displayOrder: 2,
      isFeatured: true,
      ctaText: "Start Trial",
      featureList: [
        "Up to 25 properties",
        "10 team members",
        "Advanced reporting",
        "Priority support",
      ],
      disabledFeatures: ["White-label branding"],
      trialDays: 14,
      priceInCents: 7900,
      transactionFeePercent: 0,
      isCustomPricing: false,
      seatPricing: {
        includedSeats: 10,
        additionalSeatPriceCents: 800,
        maxAdditionalSeats: 50,
      },
      limits: {
        maxProperties: 25,
        maxUnits: 100,
        maxVendors: 50,
      },
      pricing: {
        monthly: {
          priceId: "price_portfolio_monthly",
          priceInCents: 7900,
          displayPrice: "$79",
          lookUpKey: "portfolio_monthly",
        },
        annual: {
          priceId: "price_portfolio_annual",
          priceInCents: 75840,
          displayPrice: "$63.20",
          lookUpKey: "portfolio_annual",
          savings: 20,
        },
      },
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Access Control", () => {
    it("should show access restricted message for non-super-admins", () => {
      mockUseUnifiedPermissions.mockReturnValue(
        createMockPermissions({
          isSuperAdmin: false,
          isAdmin: false,
          isManager: false,
          currentRole: null,
        })
      );

      mockUseGetSubscriptionPlans.mockReturnValue({
        data: mockPlansData,
        totalCount: 2,
        isLoading: false,
        isError: false,
        error: null,
        refetch: jest.fn(),
      });

      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      expect(screen.getByText("Access Restricted")).toBeInTheDocument();
      expect(
        screen.getByText(
          /Only account owners can manage subscription and billing details/
        )
      ).toBeInTheDocument();
    });

    it("should show no active subscription message when super admin has no subscription", () => {
      mockUseUnifiedPermissions.mockReturnValue(
        createMockPermissions({
          isSuperAdmin: true,
          isAdmin: true,
          isManager: false,
          currentRole: 6,
        })
      );

      mockUseGetSubscriptionPlans.mockReturnValue({
        data: mockPlansData,
        totalCount: 2,
        isLoading: false,
        isError: false,
        error: null,
        refetch: jest.fn(),
      });

      const clientWithoutSubscription = {
        ...mockClientInfo,
        subscription: undefined,
      };

      renderWithQueryClient(
        <SubscriptionTab
          clientInfo={clientWithoutSubscription}
          inEditMode={false}
        />
      );

      expect(screen.getByText("No Active Subscription")).toBeInTheDocument();
    });
  });

  describe("Loading State", () => {
    it("should show loading state while fetching plans", () => {
      mockUseUnifiedPermissions.mockReturnValue(
        createMockPermissions({
          isSuperAdmin: true,
          isAdmin: true,
          isManager: false,
          currentRole: 6,
        })
      );

      mockUseGetSubscriptionPlans.mockReturnValue({
        data: undefined,
        totalCount: 0,
        isLoading: true,
        isError: false,
        error: null,
        refetch: jest.fn(),
      });

      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      expect(
        screen.getAllByText(/Loading subscription plans/)[0]
      ).toBeInTheDocument();
    });
  });

  describe("Subscription Display", () => {
    beforeEach(() => {
      mockUseUnifiedPermissions.mockReturnValue(
        createMockPermissions({
          isSuperAdmin: true,
          isAdmin: true,
          isManager: false,
          currentRole: 6,
        })
      );

      mockUseGetSubscriptionPlans.mockReturnValue({
        data: mockPlansData,
        totalCount: 2,
        isLoading: false,
        isError: false,
        error: null,
        refetch: jest.fn(),
      });
    });

    it("should render subscription details for super-admin", async () => {
      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        // PlanHeroSection renders the plan name
        expect(screen.getByText("Portfolio Plan")).toBeInTheDocument();
        // BillingDetailsCard renders billing details
        expect(screen.getByText("Billing Details")).toBeInTheDocument();
      });
    });

    it("should display current plan information", async () => {
      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        // PlanFeaturesCard shows "Plan Features" heading
        expect(screen.getByText("Plan Features")).toBeInTheDocument();
        expect(screen.getByText("Portfolio Plan")).toBeInTheDocument();
      });

      // Check for month text separately with case-insensitive match
      await waitFor(() => {
        const monthTexts = screen.getAllByText(/month/i);
        expect(monthTexts.length).toBeGreaterThan(0);
      });
    });

    it("should display plan features from server data", async () => {
      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        expect(screen.getByText("Up to 25 properties")).toBeInTheDocument();
        expect(screen.getByText("10 team members")).toBeInTheDocument();
        expect(screen.getByText("Advanced reporting")).toBeInTheDocument();
      });
    });

    it("should display payment method information", async () => {
      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        // PaymentMethodCard shows last 4 digits
        expect(screen.getByText(/4242/)).toBeInTheDocument();
      });
    });

    it("should display change plan section", async () => {
      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        // Change Plan appears in multiple places (hero, quick actions, section header)
        const changePlanElements = screen.getAllByText("Change Plan");
        expect(changePlanElements.length).toBeGreaterThanOrEqual(1);
        expect(screen.getByText("SELECT PLAN")).toBeInTheDocument();
      });
    });
  });

  describe("Plan Data Integration", () => {
    beforeEach(() => {
      mockUseUnifiedPermissions.mockReturnValue(
        createMockPermissions({
          isSuperAdmin: true,
          isAdmin: true,
          isManager: false,
          currentRole: 6,
        })
      );
    });

    it("should use data from useGetSubscriptionPlans hook", async () => {
      mockUseGetSubscriptionPlans.mockReturnValue({
        data: mockPlansData,
        totalCount: 2,
        isLoading: false,
        isError: false,
        error: null,
        refetch: jest.fn(),
      });

      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        // Should display plans from server data - look for plan selector
        expect(screen.getByText("SELECT PLAN")).toBeInTheDocument();
      });
    });

    it("should handle empty plans data gracefully", async () => {
      mockUseGetSubscriptionPlans.mockReturnValue({
        data: [],
        totalCount: 0,
        isLoading: false,
        isError: false,
        error: null,
        refetch: jest.fn(),
      });

      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        // When plans data is empty, currentPlan is undefined, so Plan Not Found guard shows
        expect(screen.getByText("Plan Not Found")).toBeInTheDocument();
      });
    });
  });

  describe("Usage Overview", () => {
    beforeEach(() => {
      mockUseUnifiedPermissions.mockReturnValue(
        createMockPermissions({
          isSuperAdmin: true,
          isAdmin: true,
          isManager: false,
          currentRole: 6,
        })
      );

      mockUseGetSubscriptionPlans.mockReturnValue({
        data: mockPlansData,
        totalCount: 2,
        isLoading: false,
        isError: false,
        error: null,
        refetch: jest.fn(),
      });
    });

    it("should display usage overview section with properties, units, and seats", async () => {
      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        expect(screen.getByText("Usage Overview")).toBeInTheDocument();
        expect(screen.getByText("Properties")).toBeInTheDocument();
        expect(screen.getByText("Units")).toBeInTheDocument();
        expect(screen.getByText("Team Seats")).toBeInTheDocument();
      });
    });

    it("should display danger zone with cancel plan button", async () => {
      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        expect(screen.getByText("Cancel Subscription")).toBeInTheDocument();
        expect(screen.getByText("Cancel Plan")).toBeInTheDocument();
      });
    });

    it("should display quick actions bar", async () => {
      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        const elements = screen.getAllByText("Manage Seats");
        expect(elements.length).toBeGreaterThanOrEqual(1);
      });
    });

    it("should display payment and invoices section", async () => {
      renderWithQueryClient(
        <SubscriptionTab clientInfo={mockClientInfo} inEditMode={false} />
      );

      await waitFor(() => {
        expect(screen.getByText("Payment Method")).toBeInTheDocument();
        expect(screen.getByText("Recent Invoices")).toBeInTheDocument();
      });
    });

    it("should disable cancel plan button when subscription is inactive", async () => {
      const inactiveClient = {
        ...mockClientInfo,
        subscription: {
          ...mockClientInfo.subscription!,
          status: "inactive",
        },
      };

      renderWithQueryClient(
        <SubscriptionTab clientInfo={inactiveClient} inEditMode={false} />
      );

      await waitFor(() => {
        const cancelButton = screen.getByRole("button", {
          name: /Cancel Plan/i,
        });
        expect(cancelButton).toBeDisabled();
      });
    });

    it("should show reactivate button in status banner when subscription is inactive", async () => {
      const inactiveClient = {
        ...mockClientInfo,
        subscription: {
          ...mockClientInfo.subscription!,
          status: "inactive",
        },
      };

      renderWithQueryClient(
        <SubscriptionTab clientInfo={inactiveClient} inEditMode={false} />
      );

      await waitFor(() => {
        // Reactivate appears in StatusBanner when inactive
        expect(screen.getByText("Reactivate Now")).toBeInTheDocument();
      });
    });
  });
});
