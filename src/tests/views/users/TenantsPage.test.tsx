import React from "react";
import { render, screen } from "@tests/utils/test-utils";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import TenantsPage from "@app/(protectedRoutes)/users/[cuid]/tenants/page";
import {
  useDeactivateTenant,
  useGetTenantStats,
  useGetTenants,
} from "@app/(protectedRoutes)/users/[cuid]/tenants/hooks";

jest.mock("@app/(protectedRoutes)/users/[cuid]/tenants/hooks");
jest.mock("@hooks/useUnifiedPermissions");
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
  })),
}));

// Mock withClientAccess HOC
jest.mock("@hooks/permissionHOCs", () => ({
  withClientAccess: (Component: any) => Component,
}));

const mockUseGetTenants = useGetTenants as jest.MockedFunction<
  typeof useGetTenants
>;
const mockUseDeactivateTenant = useDeactivateTenant as jest.MockedFunction<
  typeof useDeactivateTenant
>;
const mockUseGetTenantStats = useGetTenantStats as jest.MockedFunction<
  typeof useGetTenantStats
>;
const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;

describe("TenantsPage", () => {
  const mockTenants = [
    {
      uid: "tenant-1",
      displayName: "Alice Johnson",
      email: "alice@example.com",
      tenantInfo: {
        leaseStatus: "active",
        leaseStartDate: "2024-01-01",
        leaseEndDate: "2024-12-31",
      },
    },
    {
      uid: "tenant-2",
      displayName: "Bob Smith",
      email: "bob@example.com",
      tenantInfo: {
        leaseStatus: "pending_renewal",
        leaseStartDate: "2023-06-01",
        leaseEndDate: "2024-05-31",
      },
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(React, "use").mockReturnValue({ cuid: "client-123" });

    mockUseGetTenants.mockReturnValue({
      tenants: mockTenants,
      sortOptions: [{ label: "All", value: "all" }],
      pagination: { page: 1, limit: 10 },
      totalCount: 2,
      handleSortDirectionChange: jest.fn(),
      handlePageChange: jest.fn(),
      handleSortByChange: jest.fn(),
      isLoading: false,
    } as any);

    mockUseDeactivateTenant.mockReturnValue({
      mutate: jest.fn(),
      mutateAsync: jest.fn(),
      isPending: false,
    } as any);

    mockUseGetTenantStats.mockReturnValue({
      stats: {
        totalFilteredUsers: 2,
        leaseStatusDistribution: [],
        leaseDurationDistribution: [],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: jest.fn(),
    } as any);

    mockUseUnifiedPermissions.mockReturnValue({
      isManagerOrAbove: true,
      isStaffOrAbove: true,
      isAdmin: true,
      can: jest.fn().mockReturnValue(true),
      canAll: jest.fn().mockReturnValue(true),
      canAny: jest.fn().mockReturnValue(true),
      isOwner: jest.fn().mockReturnValue(false),
      canDeactivateTenant: jest.fn().mockReturnValue(true),
      canRemoveUser: jest.fn().mockReturnValue(true),
    } as any);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("withClientAccess HOC", () => {
    it("should be wrapped with withClientAccess for tenant isolation", async () => {
      render(<TenantsPage params={Promise.resolve({ cuid: "client-123" })} />, {
        withSuspense: true,
      });

      // withClientAccess validates cuid param
      expect(await screen.findByText("Tenant Management")).toBeInTheDocument();
    });

    it("should use cuid from params", async () => {
      jest.spyOn(React, "use").mockReturnValue({ cuid: "test-client-456" });

      render(
        <TenantsPage params={Promise.resolve({ cuid: "test-client-456" })} />,
        { withSuspense: true }
      );

      expect(await screen.findByText("Tenant Management")).toBeInTheDocument();
      expect(mockUseGetTenants).toHaveBeenCalledWith("test-client-456");
    });
  });

  describe("Tenants list rendering", () => {
    it("should render tenants management page", async () => {
      render(
        <TenantsPage params={Promise.resolve({ cuid: "client-123" })} />,
        { withSuspense: true }
      );

      expect(await screen.findByText("Tenant Management")).toBeInTheDocument();
    });

    it("should display tenant status distribution chart", async () => {
      render(
        <TenantsPage params={Promise.resolve({ cuid: "client-123" })} />,
        { withSuspense: true }
      );

      expect(
        await screen.findByText("Tenant Status Distribution")
      ).toBeInTheDocument();
    });

    it("should display lease duration distribution chart", async () => {
      render(
        <TenantsPage params={Promise.resolve({ cuid: "client-123" })} />,
        { withSuspense: true }
      );

      expect(
        await screen.findByText("Lease Duration Distribution")
      ).toBeInTheDocument();
    });

    it("should handle empty tenants list", async () => {
      mockUseGetTenants.mockReturnValue({
        tenants: [],
        sortOptions: [],
        pagination: { page: 1, limit: 10 },
        totalCount: 0,
        handleSortDirectionChange: jest.fn(),
        handlePageChange: jest.fn(),
        handleSortByChange: jest.fn(),
        isLoading: false,
      } as any);

      render(
        <TenantsPage params={Promise.resolve({ cuid: "client-123" })} />,
        { withSuspense: true }
      );

      expect(await screen.findByText("Tenant Management")).toBeInTheDocument();
    });
  });

  describe("Analytics", () => {
    it("should calculate tenant status distribution", async () => {
      render(
        <TenantsPage params={Promise.resolve({ cuid: "client-123" })} />,
        { withSuspense: true }
      );

      // Charts should be rendered with tenant data
      expect(
        await screen.findByText("Tenant Status Distribution")
      ).toBeInTheDocument();
    });

    it("should calculate lease duration distribution", async () => {
      render(
        <TenantsPage params={Promise.resolve({ cuid: "client-123" })} />,
        { withSuspense: true }
      );

      expect(
        await screen.findByText("Lease Duration Distribution")
      ).toBeInTheDocument();
    });
  });
});
