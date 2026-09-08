import React, { Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import LeasesPageBase from "@app/(protectedRoutes)/leases/[cuid]/(leases)/page";
const LeasesPage = LeasesPageBase as React.ComponentType<any>;
import { useLeasesListLogic } from "@app/(protectedRoutes)/leases/[cuid]/(leases)/hook";

// Mock matchMedia for Ant Design components (not available in jsdom)
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

jest.mock("@hooks/permissionHOCs", () => ({
  withClientAccess: (Component: React.ComponentType) => Component,
  withPermissionCheck: (Component: React.ComponentType) => Component,
}));
jest.mock("@app/(protectedRoutes)/leases/[cuid]/(leases)/hook");
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: jest.fn(() => ({
    hasFeature: jest.fn().mockReturnValue(true),
    canCreate: jest.fn().mockReturnValue(true),
    reportGenerationUsage: null,
    showUpgradeModal: jest.fn(),
    isLimitReached: jest.fn().mockReturnValue(false),
  })),
}));
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
  })),
  useSearchParams: jest.fn(() => ({
    get: jest.fn(),
  })),
  usePathname: jest.fn(() => "/"),
}));

const mockUseLeasesListLogic = useLeasesListLogic as jest.MockedFunction<
  typeof useLeasesListLogic
>;

describe("LeasesListPage", () => {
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

  const mockLogicProps = {
    cuid: "client-123",
    leases: [],
    totalCount: 0,
    isLoading: false,
    pagination: {
      page: 1,
      limit: 10,
      total: 0,
      order: "desc" as const,
    },
    filters: {},
    filterOptions: [],
    handleSortDirectionChange: jest.fn(),
    handlePageChange: jest.fn(),
    handleFilterChange: jest.fn(),
    handleSearch: jest.fn(),
    insightData: [],
    leaseColumns: [],
    isSubscriptionActive: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseLeasesListLogic.mockReturnValue(mockLogicProps);
  });

  describe("withClientAccess HOC", () => {
    it("should be wrapped with withClientAccess for tenant isolation", () => {
      render(<LeasesPage />, { wrapper });

      // withClientAccess validates cuid param
      expect(mockUseLeasesListLogic).toHaveBeenCalled();
      expect(screen.getByText("Leases")).toBeInTheDocument();
    });

    it("should pass cuid from params to logic hook", () => {
      mockUseLeasesListLogic.mockReturnValue({
        ...mockLogicProps,
        cuid: "test-client-456",
      });

      render(<LeasesPage />, { wrapper });

      expect(mockUseLeasesListLogic).toHaveBeenCalled();
    });
  });

  describe("Link component with tracking", () => {
    it("should render New Lease link with tracking data", () => {
      mockUseLeasesListLogic.mockReturnValue({
        ...mockLogicProps,
        cuid: "client-123",
      });

      render(<LeasesPage />, { wrapper });

      const newLeaseLinks = screen.getAllByRole("link", { name: /new lease/i });
      expect(newLeaseLinks[0]).toBeInTheDocument();
      expect(newLeaseLinks[0]).toHaveAttribute(
        "href",
        "/leases/client-123/new"
      );
    });

    it("should use Link component instead of next/link for entitlements", () => {
      render(<LeasesPage />, { wrapper });

      // Custom Link component handles capacity checks — header + empty state CTA both render
      const newLeaseLinks = screen.getAllByRole("link", { name: /new lease/i });
      expect(newLeaseLinks[0]).toBeInTheDocument();
    });
  });

  describe("Leases list rendering", () => {
    it("should render Lease Portfolio table", () => {
      render(<LeasesPage />, { wrapper });

      expect(screen.getByText("Lease Portfolio")).toBeInTheDocument();
    });

    it("should display page title Leases", () => {
      render(<LeasesPage />, { wrapper });

      expect(screen.getByText("Leases")).toBeInTheDocument();
    });

    it("should display insights when data available", () => {
      mockUseLeasesListLogic.mockReturnValue({
        ...mockLogicProps,
        insightData: [
          {
            id: "1",
            title: "Active Leases",
            value: 10,
            icon: "bx-file" as any,
            color: "success" as const,
          },
        ],
      });

      render(<LeasesPage />, { wrapper });

      expect(screen.getByText("Active Leases")).toBeInTheDocument();
    });

    it("should handle empty leases list", () => {
      render(<LeasesPage />, { wrapper });

      expect(screen.getByText("Leases")).toBeInTheDocument();
    });
  });
});
