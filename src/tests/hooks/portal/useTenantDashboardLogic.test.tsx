import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useTenantDashboardLogic } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/dashboard/hooks/useTenantDashboardLogic";

// ── Mocks ────────────────────────────────────────────────────────────────────

const CUID = "client-abc";
const UID = "user-xyz";

// The facility wallet (a plan feature) stays off in these tests
jest.mock("@hooks/contexts/EntitlementsContext", () => ({
  useEntitlements: () => ({ hasFeature: () => false }),
}));
jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return { ...actual, use: jest.fn(() => ({ cuid: CUID, uid: UID })) };
});

const mockUseGetClientTenant = jest.fn();
jest.mock("@app/(protectedRoutes)/users/[cuid]/tenants/hooks", () => ({
  useGetClientTenant: (...args: unknown[]) => mockUseGetClientTenant(...args),
}));

jest.mock("@services/lease", () => ({
  leaseService: {
    getFilteredLeases: jest.fn().mockResolvedValue({ items: [] }),
  },
}));

const mockPayCharge = jest.fn();
jest.mock("@services/payment", () => ({
  paymentService: {
    listPayments: jest.fn().mockResolvedValue({ data: { items: [] } }),
    payCharge: (...args: unknown[]) => mockPayCharge(...args),
  },
}));

const mockUseTenantPaymentMethod = jest.fn();
jest.mock(
  "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/hooks/useTenantPaymentMethod",
  () => ({
    useTenantPaymentMethod: (...args: unknown[]) =>
      mockUseTenantPaymentMethod(...args),
  })
);

// Silence useNotification
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    openNotification: jest.fn(),
    message: { error: jest.fn() },
  }),
}));

jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));

// ── Fixtures ──────────────────────────────────────────────────────────────────

const activeLeaseItem = {
  luid: "lease-1",
  leaseNumber: "L-001",
  propertyAddress: "123 Main St",
  propertyName: "Main Building",
  unitNumber: "4B",
  rentAmount: 1500,
  currency: "USD",
  startDate: "2025-01-01",
  endDate: "2026-01-01",
  status: "active",
};

const pendingPayment = {
  pytuid: "pyt-001",
  baseAmount: 1500,
  amount: 1500,
  dueDate: "2026-05-01",
  status: "pending",
  paymentType: "rent",
  currency: "USD",
};

const mockTenant = {
  profile: { firstName: "Alice" },
  tenantMetrics: {
    totalRentPaid: 18000,
    onTimePaymentRate: 95,
    averagePaymentDelay: 0,
    totalMaintenanceRequests: 2,
  },
};

const bankPaymentMethod = {
  hasPaymentMethod: true,
  bankName: "Chase",
  last4: "4242",
  accountType: "checking",
};

// ── Wrapper ───────────────────────────────────────────────────────────────────

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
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
    mockUseTenantPaymentMethod.mockReturnValue({
      paymentMethod: null,
      isLoading: false,
    });
  });

  describe("when tenant data is loaded", () => {
    beforeEach(() => {
      mockUseGetClientTenant.mockReturnValue({
        tenant: mockTenant,
        isLoading: false,
      });

      const { leaseService } = jest.requireMock("@services/lease");
      leaseService.getFilteredLeases.mockResolvedValue({
        items: [activeLeaseItem],
      });
    });

    it("returns firstName from profile", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.firstName).toBe("Alice");
    });

    it("returns activeLease from lease query once loaded", async () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => {
        expect(result.current.activeLease?.luid).toBe("lease-1");
      });
    });
  });

  describe("when tenant has no active leases", () => {
    beforeEach(() => {
      mockUseGetClientTenant.mockReturnValue({
        tenant: mockTenant,
        isLoading: false,
      });
      const { leaseService } = jest.requireMock("@services/lease");
      leaseService.getFilteredLeases.mockResolvedValue({ items: [] });
    });

    it("returns undefined activeLease when no active lease exists", async () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
      expect(result.current.activeLease).toBeUndefined();
    });
  });

  describe("when tenant is null", () => {
    beforeEach(() => {
      mockUseGetClientTenant.mockReturnValue({
        tenant: null,
        isLoading: false,
      });
    });

    it("defaults firstName to 'Tenant'", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.firstName).toBe("Tenant");
    });
  });

  // ── Payment method forwarding ────────────────────────────────────────────────

  // ── Pay Now flow ─────────────────────────────────────────────────────────────

  describe("handleDashboardPayNow", () => {
    beforeEach(() => {
      mockUseGetClientTenant.mockReturnValue({
        tenant: mockTenant,
        isLoading: false,
      });
      mockUseTenantPaymentMethod.mockReturnValue({
        paymentMethod: bankPaymentMethod,
        isLoading: false,
      });
      const { paymentService } = jest.requireMock("@services/payment");
      paymentService.listPayments.mockResolvedValue({
        data: { items: [pendingPayment] },
      });
      const { leaseService } = jest.requireMock("@services/lease");
      leaseService.getFilteredLeases.mockResolvedValue({
        items: [activeLeaseItem],
      });
    });

    it("lists actionable payments without a tenant id — the API scopes them to the tenant", async () => {
      mockUseGetClientTenant.mockReturnValue({
        tenant: { ...mockTenant, profile: { firstName: "Alice" } },
        isLoading: false,
      });
      const { paymentService } = jest.requireMock("@services/payment");
      renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => {
        expect(paymentService.listPayments).toHaveBeenCalledWith(CUID, {
          status: "pending,overdue,failed",
          limit: 1,
          sortDirection: "asc",
        });
      });
    });

    it("sets confirmPayment to firstActionablePayment when handleDashboardPayNow is called", async () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => {
        expect(result.current.firstActionablePayment).not.toBeNull();
      });

      act(() => {
        result.current.handleDashboardPayNow();
      });

      expect(result.current.confirmPayment?.pytuid).toBe("pyt-001");
    });
  });

  describe("handleDashboardConfirmPay", () => {
    beforeEach(() => {
      mockUseGetClientTenant.mockReturnValue({
        tenant: mockTenant,
        isLoading: false,
      });
      mockUseTenantPaymentMethod.mockReturnValue({
        paymentMethod: bankPaymentMethod,
        isLoading: false,
      });
      const { paymentService } = jest.requireMock("@services/payment");
      paymentService.listPayments.mockResolvedValue({
        data: { items: [pendingPayment] },
      });
      mockPayCharge.mockResolvedValue({ success: true });
    });

    it("calls payCharge with the correct pytuid", async () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => {
        expect(result.current.firstActionablePayment).not.toBeNull();
      });

      act(() => {
        result.current.handleDashboardPayNow();
      });

      await act(async () => {
        result.current.handleDashboardConfirmPay();
      });

      await waitFor(() => {
        expect(mockPayCharge).toHaveBeenCalledWith(CUID, "pyt-001");
      });
    });

    it("does not call payCharge if confirmPayment is null", () => {
      const { result } = renderHook(() => useTenantDashboardLogic({ params }), {
        wrapper: makeWrapper(),
      });

      act(() => {
        result.current.handleDashboardConfirmPay();
      });

      expect(mockPayCharge).not.toHaveBeenCalled();
    });
  });
});
