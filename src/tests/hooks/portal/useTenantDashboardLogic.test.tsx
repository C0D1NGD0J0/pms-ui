import React from "react";
import { renderHook } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useTenantDashboardLogic } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/dashboard/hooks/useTenantDashboardLogic";

// ── Mocks ────────────────────────────────────────────────────────────────────

const CUID = "client-abc";
const UID = "user-xyz";

jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return { ...actual, use: jest.fn(() => ({ cuid: CUID, uid: UID })) };
});

const mockUseGetClientTenant = jest.fn();
jest.mock("@app/(protectedRoutes)/users/[cuid]/tenants/hooks", () => ({
  useGetClientTenant: (...args: unknown[]) => mockUseGetClientTenant(...args),
}));

jest.mock("@utils/dateFormatter", () => ({
  formatDate: () => "Jan 1, 2026",
}));

jest.mock("@utils/currencyMapper", () => ({
  formatCurrency: (n: number) => `$${n.toFixed(2)}`,
}));

// ── Fixtures ──────────────────────────────────────────────────────────────────

const activeLease = {
  luid: "lease-1",
  leaseNumber: "L-001",
  propertyAddress: "123 Main St",
  unitNumber: "4B",
  monthlyRent: 1500,
  startDate: "2025-01-01",
  endDate: "2026-01-01",
};

const mockTenant = {
  profile: { firstName: "Alice" },
  tenantInfo: { activeLeases: [activeLease] },
  tenantMetrics: { openRequests: 2, pendingPayments: 1 },
};

// ── Wrapper ───────────────────────────────────────────────────────────────────

function makeWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
  Wrapper.displayName = "QueryWrapper";
  return Wrapper;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("useTenantDashboardLogic", () => {
  const params = Promise.resolve({ cuid: CUID, uid: UID });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("calls useGetClientTenant with cuid, uid and lease include", () => {
    mockUseGetClientTenant.mockReturnValue({ tenant: null, isLoading: true });
    renderHook(() => useTenantDashboardLogic({ params }), { wrapper: makeWrapper() });
    expect(mockUseGetClientTenant).toHaveBeenCalledWith(CUID, UID, ["lease"]);
  });

  it("exposes isLoading from the underlying hook", () => {
    mockUseGetClientTenant.mockReturnValue({ tenant: null, isLoading: true });
    const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
      wrapper: makeWrapper(),
    });
    expect(result.current.isLoading).toBe(true);
  });

  describe("when tenant data is loaded", () => {
    beforeEach(() => {
      mockUseGetClientTenant.mockReturnValue({ tenant: mockTenant, isLoading: false });
    });

    it("returns the active lease", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.activeLease).toEqual(activeLease);
    });

    it("returns the tenant metrics", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.metrics).toEqual(mockTenant.tenantMetrics);
    });

    it("returns firstName from profile", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.firstName).toBe("Alice");
    });

    it("builds leaseInfoItems with correct labels", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      const labels = result.current.leaseInfoItems.map((i) => i.label);
      expect(labels).toEqual(
        expect.arrayContaining(["Property", "Unit", "Monthly Rent", "Lease Start", "Lease End", "Lease Number"])
      );
    });

    it("formats monthly rent as currency", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      const rentItem = result.current.leaseInfoItems.find((i) => i.label === "Monthly Rent");
      expect(rentItem?.value).toBe("$1500.00");
    });

    it("uses leaseNumber over luid for Lease Number item", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      const numItem = result.current.leaseInfoItems.find((i) => i.label === "Lease Number");
      expect(numItem?.value).toBe("L-001");
    });
  });

  describe("when tenant has no active leases", () => {
    beforeEach(() => {
      mockUseGetClientTenant.mockReturnValue({
        tenant: { ...mockTenant, tenantInfo: { activeLeases: [] } },
        isLoading: false,
      });
    });

    it("returns empty leaseInfoItems", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.leaseInfoItems).toHaveLength(0);
    });

    it("returns undefined activeLease", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.activeLease).toBeUndefined();
    });
  });

  describe("when tenant is null", () => {
    beforeEach(() => {
      mockUseGetClientTenant.mockReturnValue({ tenant: null, isLoading: false });
    });

    it("defaults firstName to 'Tenant'", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.firstName).toBe("Tenant");
    });

    it("returns empty leaseInfoItems", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.leaseInfoItems).toHaveLength(0);
    });
  });
});
