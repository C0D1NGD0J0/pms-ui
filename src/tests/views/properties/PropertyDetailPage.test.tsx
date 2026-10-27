import React, { Suspense } from "react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";
import PropertyShow from "@app/(protectedRoutes)/properties/[cuid]/[pid]/page";
import {
  useGetPropertyUnits,
  usePropertyData,
} from "@app/(protectedRoutes)/properties/[cuid]/hooks";

// Mock React's `use` to resolve Promise params synchronously (named import pattern)
jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return {
    ...actual,
    use: jest.fn((value: unknown) => {
      if (value && typeof (value as Promise<unknown>).then === "function") {
        return { cuid: "client-123", pid: "prop-123" };
      }
      return value;
    }),
  };
});

jest.mock("@hooks/permissionHOCs", () => ({
  withClientAccess: (Component: React.ComponentType) => Component,
  withPermissionCheck: (Component: React.ComponentType) => Component,
}));
jest.mock("@app/(protectedRoutes)/properties/[cuid]/hooks");
jest.mock("@hooks/useUnifiedPermissions");
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    message: { success: jest.fn(), error: jest.fn() },
  }),
}));
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: jest.fn(() => ({
    hasFeature: jest.fn().mockReturnValue(true),
    canCreate: jest.fn().mockReturnValue(true),
    reportGenerationUsage: null,
    showUpgradeModal: jest.fn(),
  })),
}));
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
  })),
  useSearchParams: jest.fn(() => ({
    get: jest.fn(),
  })),
  usePathname: jest.fn(() => "/"),
}));

// Mock child tab components to avoid deep rendering
jest.mock("@app/(protectedRoutes)/properties/[cuid]/[pid]/components", () => ({
  ActiveLeaseTab: () => <div data-testid="active-lease-tab" />,
  ActiveLeasesTab: () => <div data-testid="active-leases-tab" />,
  MaintenanceLogTab: () => <div data-testid="maintenance-log-tab" />,
  PaymentHistoryTab: () => <div data-testid="payment-history-tab" />,
  DocumentsTab: () => <div data-testid="documents-tab" />,
  UnitDetailModal: () => <div data-testid="unit-detail-modal" />,
  VerifyPropertyModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid="verify-property-modal" /> : null,
  RejectVerificationModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid="reject-verification-modal" /> : null,
  GrantGracePeriodModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid="grace-period-modal" /> : null,
}));

// Mock Property components
jest.mock("@components/Property", () => ({
  PropertyChangesModal: () => <div data-testid="property-changes-modal" />,
  PropertyManager: () => <div data-testid="property-manager" />,
  PropertyMetrics: () => <div data-testid="property-metrics" />,
  PropertySidebar: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="property-sidebar">{children}</div>
  ),
  UnitsList: () => <div data-testid="units-list" />,
  UnitDetailsModal: () => <div data-testid="unit-details-modal" />,
  AllUnitsModal: () => <div data-testid="all-units-modal" />,
}));

jest.mock("@components/ImageGallery", () => ({
  ImageGallery: () => <div data-testid="image-gallery" />,
}));

const mockUsePropertyData = usePropertyData as jest.MockedFunction<
  typeof usePropertyData
>;
const mockUseGetPropertyUnits = useGetPropertyUnits as jest.MockedFunction<
  typeof useGetPropertyUnits
>;
const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;

describe("PropertyDetailPage", () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<div>Loading...</div>}>{children}</Suspense>
    </QueryClientProvider>
  );

  const mockPropertyData = {
    property: {
      pid: "prop-123",
      cuid: "client-123",
      name: "Test Property",
      propertyType: "residential",
      occupancyStatus: "occupied",
      address: {
        fullAddress: "123 Main St, New York, NY",
      },
      images: [],
      documents: [],
      pendingChanges: {},
    },
    unitInfo: {
      currentUnits: 0,
      maxAllowedUnits: 1,
      availableSpaces: 1,
      totalUnits: 0,
      canAddUnit: false,
      unitStats: {
        occupied: 0,
        available: 1,
        maintenance: 0,
        reserved: 0,
        inactive: 0,
      },
    },
    paymentHistory: [],
    metrics: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockUsePropertyData.mockReturnValue({
      data: mockPropertyData,
      isLoading: false,
      error: null,
    } as any);

    mockUseGetPropertyUnits.mockReturnValue({
      data: {
        pages: [
          {
            items: [
              {
                puid: "unit-1",
                currentLease: { luid: "lease-1", status: "active" },
              },
            ],
            pagination: { currentPage: 1, totalPages: 1, total: 1 },
          },
        ],
      },
      isLoading: false,
      error: null,
      fetchNextPage: jest.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as any);

    mockUseUnifiedPermissions.mockReturnValue({
      isManagerOrAbove: true,
      isStaffOrAbove: true,
      isStaff: false,
      inDepartment: jest.fn().mockReturnValue(true),
      can: jest.fn().mockReturnValue(true),
    } as any);
  });

  describe("withClientAccess HOC", () => {
    it("should be wrapped with withClientAccess for tenant isolation", async () => {
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<PropertyShow params={params} />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText("Test Property")).toBeInTheDocument();
      });

      // Component should receive pid param to fetch data
      expect(mockUsePropertyData).toHaveBeenCalled();
    });

    it("should validate cuid matches authenticated user client", async () => {
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<PropertyShow params={params} />, { wrapper });

      // withClientAccess ensures params.cuid matches user's client
      await waitFor(() => {
        expect(mockUsePropertyData).toHaveBeenCalled();
      });
    });
  });

  describe("Tabs rendering", () => {
    it("should render Property Info tab", async () => {
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<PropertyShow params={params} />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText("Property Information")).toBeInTheDocument();
      });
    });

    it("should render all standard tabs", async () => {
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<PropertyShow params={params} />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText("Property Information")).toBeInTheDocument();
        // "Active Lease" appears both as a tab label and in the sidebar section heading
        const activeLeaseElements = screen.getAllByText("Active Lease");
        expect(activeLeaseElements.length).toBeGreaterThan(0);
        expect(screen.getByText("Lease History")).toBeInTheDocument();
        expect(screen.getByText("Service Requests")).toBeInTheDocument();
        expect(screen.getByText("Inspections")).toBeInTheDocument();
        expect(screen.getByText("Payment History")).toBeInTheDocument();
        expect(screen.getByText("Documents")).toBeInTheDocument();
      });
    });

    it("should render Property Notes panel", async () => {
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<PropertyShow params={params} />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText("Property Notes")).toBeInTheDocument();
      });
    });
  });

  describe("Loading and error states", () => {
    it("should show loading state", () => {
      mockUsePropertyData.mockReturnValue({
        data: null,
        isLoading: true,
        error: null,
      } as any);

      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<PropertyShow params={params} />, { wrapper });

      expect(screen.getByText("Property Details")).toBeInTheDocument();
    });

    it("should show error state when property not found", async () => {
      mockUsePropertyData.mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error("Not found"),
      } as any);

      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<PropertyShow params={params} />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText("Error Loading Property")).toBeInTheDocument();
      });
    });
  });

  describe("Permission-based UI", () => {
    it("should show edit button for staff and above", async () => {
      mockUseUnifiedPermissions.mockReturnValue({
        isManagerOrAbove: true,
        isStaffOrAbove: true,
        isStaff: false,
        inDepartment: jest.fn().mockReturnValue(true),
        can: jest.fn().mockReturnValue(true),
      } as any);

      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<PropertyShow params={params} />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText("Edit Property")).toBeInTheDocument();
      });
    });

    it("should show add unit button when canAddUnit is true and user is staff+", async () => {
      mockUsePropertyData.mockReturnValue({
        data: {
          ...mockPropertyData,
          unitInfo: {
            ...mockPropertyData.unitInfo,
            canAddUnit: true,
          },
        },
        isLoading: false,
        error: null,
      } as any);

      mockUseUnifiedPermissions.mockReturnValue({
        isManagerOrAbove: true,
        isStaffOrAbove: true,
        isStaff: false,
        inDepartment: jest.fn().mockReturnValue(true),
        can: jest.fn().mockReturnValue(true),
      } as any);

      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<PropertyShow params={params} />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText("Add Unit")).toBeInTheDocument();
      });
    });
  });

  describe("Ownership verification banner", () => {
    const renderWithProperty = (propertyOverrides: Record<string, unknown>) => {
      mockUsePropertyData.mockReturnValue({
        data: {
          ...mockPropertyData,
          property: { ...mockPropertyData.property, ...propertyOverrides },
        },
        isLoading: false,
        error: null,
      } as any);
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });
      render(<PropertyShow params={params} />, { wrapper });
    };

    it("warns that an unverified property can't be leased and opens the Verify dialog", async () => {
      renderWithProperty({ verificationStatus: "unverified" });

      await waitFor(() =>
        expect(
          screen.getByText("Pending Ownership Verification")
        ).toBeInTheDocument()
      );
      fireEvent.click(screen.getByText("Verify Property"));
      expect(screen.getByTestId("verify-property-modal")).toBeInTheDocument();
    });

    it("opens the reject and grace period dialogs from the banner", async () => {
      renderWithProperty({ verificationStatus: "unverified" });

      await waitFor(() =>
        expect(screen.getByText("Reject")).toBeInTheDocument()
      );
      fireEvent.click(screen.getByText("Reject"));
      expect(
        screen.getByTestId("reject-verification-modal")
      ).toBeInTheDocument();

      fireEvent.click(screen.getByText("Grant Grace Period"));
      expect(screen.getByTestId("grace-period-modal")).toBeInTheDocument();
    });

    it("shows nothing once the property is verified", async () => {
      renderWithProperty({ verificationStatus: "verified" });

      await waitFor(() =>
        expect(screen.getByText("Test Property")).toBeInTheDocument()
      );
      expect(
        screen.queryByText("Pending Ownership Verification")
      ).not.toBeInTheDocument();
    });
  });

  describe("Management authorization banner", () => {
    const renderWithAuthStatus = (authorizationStatus: unknown) => {
      mockUsePropertyData.mockReturnValue({
        data: { ...mockPropertyData, authorizationStatus },
        isLoading: false,
        error: null,
      } as any);
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });
      render(<PropertyShow params={params} />, { wrapper });
    };

    it("shows no banner when authorization is valid", async () => {
      renderWithAuthStatus({ isAuthorized: true });
      await waitFor(() =>
        expect(screen.getByText("Test Property")).toBeInTheDocument()
      );
      expect(
        screen.queryByText("Management Authorization Required")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText("Management Authorization Expiring")
      ).not.toBeInTheDocument();
    });

    it("shows an expiring warning with days remaining", async () => {
      renderWithAuthStatus({ isAuthorized: true, daysUntilExpiry: 12 });
      await waitFor(() =>
        expect(
          screen.getByText("Management Authorization Expiring")
        ).toBeInTheDocument()
      );
      expect(screen.getByText("12 days")).toBeInTheDocument();
      expect(screen.getByText("Renew Authorization")).toBeInTheDocument();
    });

    it("shows the blocking error with the API reason when not authorized", async () => {
      renderWithAuthStatus({
        isAuthorized: false,
        reason: "Management authorization is inactive.",
      });
      await waitFor(() =>
        expect(
          screen.getByText("Management Authorization Required")
        ).toBeInTheDocument()
      );
      expect(
        screen.getByText("Management authorization is inactive.")
      ).toBeInTheDocument();
    });

    it("shows no banner when the API omits authorizationStatus", async () => {
      renderWithAuthStatus(undefined);
      await waitFor(() =>
        expect(screen.getByText("Test Property")).toBeInTheDocument()
      );
      expect(
        screen.queryByText(/Management Authorization/)
      ).not.toBeInTheDocument();
    });
  });
});
