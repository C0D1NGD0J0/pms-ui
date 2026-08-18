import React from "react";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

const CUID = "client-abc";
const UID = "user-xyz";

jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return { ...actual, use: jest.fn(() => ({ cuid: CUID, uid: UID })) };
});

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => ({
    get: jest.fn().mockReturnValue(null),
    toString: () => "",
  }),
}));

jest.mock("@services/lease", () => ({
  leaseService: {
    getFilteredLeases: jest.fn(),
  },
}));

jest.mock("@services/guestPass", () => ({
  guestPassService: {
    getMyPasses: jest.fn().mockResolvedValue({ data: { passes: [] } }),
    getStats: jest.fn().mockResolvedValue({ data: {} }),
    createPass: jest.fn(),
    revokePass: jest.fn(),
  },
}));

jest.mock("@services/maintenance", () => ({
  maintenanceService: {
    listRequests: jest.fn().mockResolvedValue({ data: { items: [] } }),
    getStats: jest.fn().mockResolvedValue({ data: {} }),
  },
  rawToListItem: (item: unknown) => item,
}));

jest.mock("@services/payment", () => ({
  paymentService: {
    listPayments: jest.fn().mockResolvedValue({ data: { items: [] } }),
  },
}));

const mockOpenNotification = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));

jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));

jest.mock("@hooks/useCardPayment", () => ({
  useCardPayment: () => ({
    confirmPayment: null,
    setConfirmPayment: jest.fn(),
    isRedirecting: false,
    isPaying: false,
    handlePayNow: jest.fn(),
    handleConfirmPay: jest.fn(),
    handlePayWithCard: jest.fn(),
  }),
}));

jest.mock("@hooks/usePaymentsList", () => ({
  usePaymentsList: () => ({
    payments: [],
    stats: null,
    isLoading: false,
    statusFilter: "",
    handleStatusFilter: jest.fn(),
    payingPytuid: null,
  }),
}));

jest.mock(
  "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/hooks/useTenantPaymentMethod",
  () => ({
    useTenantPaymentMethod: () => ({
      paymentMethod: null,
      isLoading: false,
      removePaymentMethod: jest.fn(),
      isRemoving: false,
      updatePaymentMethod: jest.fn(),
      setupCardPaymentMethod: jest.fn(),
    }),
  })
);

// useEvent is called inside useMaintenanceRequests — stub it out
jest.mock("@hooks/event/useEvent", () => ({
  useEvent: jest.fn(),
}));

// useTableFilter just passes data through for our purposes
jest.mock("@hooks/useTableFilter", () => ({
  useTableFilter: ({ data }: { data: unknown[] }) => ({
    filteredData: data,
    searchTerm: "",
    handleSearchChange: jest.fn(),
    clearSearch: jest.fn(),
  }),
}));

const mockUseAuth = jest.fn();
jest.mock("@store/auth.store", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseCurrentUser = jest.fn();
jest.mock("@hooks/useCurrentUser", () => ({
  useCurrentUser: () => mockUseCurrentUser(),
}));

import { leaseService } from "@services/lease";
import { useTenantPaymentsLogic } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/hooks/useTenantPaymentsLogic";
import { useGuestRequestsLogic } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/guest-requests/hooks/useGuestRequestsLogic";
import { useTenantServiceRequestsLogic } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/service-requests/hooks/useTenantServiceRequestsLogic";

const mockGetFilteredLeases = leaseService.getFilteredLeases as jest.Mock;

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
  Wrapper.displayName = "QueryWrapper";
  return Wrapper;
}

const params = Promise.resolve({ cuid: CUID, uid: UID });

const makeUser = (pendingDeactivation: boolean) => ({
  client: {
    pendingDeactivation,
    isFormerTenant: false,
    tenantFeatures: { maintenanceRequests: true, onlinePayments: true },
    clientDisplayName: "Acme PM",
  },
  displayName: "Alice Tenant",
  fullname: "Alice Tenant",
});

const makeActiveLease = () => ({
  luid: "lease-1",
  status: LeaseStatusEnum.ACTIVE,
  gracePeriodDays: 5,
  property: { pid: "prop-1" },
  propertyId: "prop-1",
  unitPuid: "unit-1",
});

describe("useTenantServiceRequestsLogic — lockdown behavior", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default: lease query returns nothing (not relevant for SR lockdown)
    mockGetFilteredLeases.mockResolvedValue({ items: [] });
  });

  describe("when user.client.pendingDeactivation is true", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({ user: makeUser(true) });
    });

    it("returns isPendingDeactivation as true", () => {
      const { result } = renderHook(
        () => useTenantServiceRequestsLogic({ params }),
        { wrapper: makeWrapper() }
      );
      expect(result.current.isPendingDeactivation).toBe(true);
    });
  });

  describe("when user.client.pendingDeactivation is false", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({ user: makeUser(false) });
    });

    it("returns isPendingDeactivation as false", () => {
      const { result } = renderHook(
        () => useTenantServiceRequestsLogic({ params }),
        { wrapper: makeWrapper() }
      );
      expect(result.current.isPendingDeactivation).toBe(false);
    });
  });

  describe("when user.client.pendingDeactivation is not set", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { client: {}, displayName: "Alice" },
      });
    });

    it("defaults isPendingDeactivation to false", () => {
      const { result } = renderHook(
        () => useTenantServiceRequestsLogic({ params }),
        { wrapper: makeWrapper() }
      );
      expect(result.current.isPendingDeactivation).toBe(false);
    });
  });
});

describe("useTenantPaymentsLogic — lockdown behavior", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("isPendingDeactivation", () => {
    it("returns true when user.client.pendingDeactivation is true", () => {
      mockUseAuth.mockReturnValue({ user: makeUser(true) });
      mockGetFilteredLeases.mockResolvedValue({ items: [] });

      const { result } = renderHook(() => useTenantPaymentsLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.isPendingDeactivation).toBe(true);
    });

    it("returns false when user.client.pendingDeactivation is false", () => {
      mockUseAuth.mockReturnValue({ user: makeUser(false) });
      mockGetFilteredLeases.mockResolvedValue({ items: [] });

      const { result } = renderHook(() => useTenantPaymentsLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.isPendingDeactivation).toBe(false);
    });

    it("defaults to false when pendingDeactivation is not set on client", () => {
      mockUseAuth.mockReturnValue({ user: { client: {} } });
      mockGetFilteredLeases.mockResolvedValue({ items: [] });

      const { result } = renderHook(() => useTenantPaymentsLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.isPendingDeactivation).toBe(false);
    });
  });

  describe("hasActiveLease", () => {
    it("returns false when the lease query returns no items", async () => {
      mockUseAuth.mockReturnValue({ user: makeUser(false) });
      mockGetFilteredLeases.mockResolvedValue({ items: [] });

      const { result } = renderHook(() => useTenantPaymentsLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(mockGetFilteredLeases).toHaveBeenCalled());
      expect(result.current.hasActiveLease).toBe(false);
    });

    it("returns false when lease items exist but none are active", async () => {
      mockUseAuth.mockReturnValue({ user: makeUser(false) });
      mockGetFilteredLeases.mockResolvedValue({
        items: [{ luid: "lease-2", status: LeaseStatusEnum.EXPIRED }],
      });

      const { result } = renderHook(() => useTenantPaymentsLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(mockGetFilteredLeases).toHaveBeenCalled());
      expect(result.current.hasActiveLease).toBe(false);
    });

    it("returns true when an active lease exists in the query data", async () => {
      mockUseAuth.mockReturnValue({ user: makeUser(false) });
      mockGetFilteredLeases.mockResolvedValue({
        items: [makeActiveLease()],
      });

      const { result } = renderHook(() => useTenantPaymentsLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.hasActiveLease).toBe(true));
    });

    it("returns true even when user is pendingDeactivation and active lease exists", async () => {
      mockUseAuth.mockReturnValue({ user: makeUser(true) });
      mockGetFilteredLeases.mockResolvedValue({
        items: [makeActiveLease()],
      });

      const { result } = renderHook(() => useTenantPaymentsLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.hasActiveLease).toBe(true));
      expect(result.current.isPendingDeactivation).toBe(true);
    });
  });
});

describe("useGuestRequestsLogic — lockdown behavior", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    const { guestPassService } = jest.requireMock("@services/guestPass");
    guestPassService.getMyPasses.mockResolvedValue({ data: { passes: [] } });
    guestPassService.getStats.mockResolvedValue({ data: {} });
  });

  describe("isPendingDeactivation", () => {
    it("returns true when user.client.pendingDeactivation is true", () => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser(true) });
      mockGetFilteredLeases.mockResolvedValue({ items: [makeActiveLease()] });

      const { result } = renderHook(() => useGuestRequestsLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.isPendingDeactivation).toBe(true);
    });

    it("returns false when user.client.pendingDeactivation is false", () => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser(false) });
      mockGetFilteredLeases.mockResolvedValue({ items: [makeActiveLease()] });

      const { result } = renderHook(() => useGuestRequestsLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.isPendingDeactivation).toBe(false);
    });

    it("defaults to false when pendingDeactivation is not set", () => {
      mockUseCurrentUser.mockReturnValue({ user: { client: {} } });
      mockGetFilteredLeases.mockResolvedValue({ items: [] });

      const { result } = renderHook(() => useGuestRequestsLogic({ params }), {
        wrapper: makeWrapper(),
      });
      expect(result.current.isPendingDeactivation).toBe(false);
    });
  });

  describe("handleOpenCreateModal — lockdown gate", () => {
    it("shows error notification and does NOT open modal when isPendingDeactivation is true (even with active lease)", async () => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser(true) });
      mockGetFilteredLeases.mockResolvedValue({ items: [makeActiveLease()] });

      const { result } = renderHook(() => useGuestRequestsLogic({ params }), {
        wrapper: makeWrapper(),
      });

      // Wait for lease query to populate activeLease
      await waitFor(() => expect(mockGetFilteredLeases).toHaveBeenCalled());

      act(() => {
        result.current.handleOpenCreateModal();
      });

      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Account Restricted",
        "Guest passes are unavailable while your account deactivation is pending."
      );
      expect(result.current.isCreateModalOpen).toBe(false);
    });

    it("shows error notification and does NOT open modal when activeLease is null (no pending deactivation)", async () => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser(false) });
      mockGetFilteredLeases.mockResolvedValue({ items: [] });

      const { result } = renderHook(() => useGuestRequestsLogic({ params }), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(mockGetFilteredLeases).toHaveBeenCalled());

      act(() => {
        result.current.handleOpenCreateModal();
      });

      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "No Active Lease",
        "You need an active lease to create a guest pass."
      );
      expect(result.current.isCreateModalOpen).toBe(false);
    });

    it("opens modal when isPendingDeactivation is false and active lease exists", async () => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser(false) });
      mockGetFilteredLeases.mockResolvedValue({ items: [makeActiveLease()] });

      const { result } = renderHook(() => useGuestRequestsLogic({ params }), {
        wrapper: makeWrapper(),
      });

      // Wait until activeLease is populated from the query
      await waitFor(() => expect(mockGetFilteredLeases).toHaveBeenCalled());

      // Re-render so useMemo picks up the leaseData
      await waitFor(() => {
        act(() => {
          result.current.handleOpenCreateModal();
        });
        expect(result.current.isCreateModalOpen).toBe(true);
      });

      expect(mockOpenNotification).not.toHaveBeenCalled();
    });
  });
});
