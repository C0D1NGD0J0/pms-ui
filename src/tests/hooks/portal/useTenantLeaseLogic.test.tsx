import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { LeaseStatusEnum, LeaseTypeEnum } from "@interfaces/lease.interface";
import {
  useTenantLeaseLogic,
  STATUS_BADGE_MAP,
  formatLeaseType,
  STATUS_OPTIONS,
} from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/lease/hooks/useTenantLeaseLogic";

// ── Mocks ────────────────────────────────────────────────────────────────────

const CUID = "client-abc";
const UID = "user-xyz";

jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return { ...actual, use: jest.fn(() => ({ cuid: CUID, uid: UID })) };
});

jest.mock("@services/lease", () => ({
  leaseService: {
    getFilteredLeases: jest.fn(),
  },
}));

import { leaseService } from "@services/lease";
const mockGetFilteredLeases = leaseService.getFilteredLeases as jest.Mock;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeLease = (luid: string, status: LeaseStatusEnum) => ({
  luid,
  status,
  startDate: "2025-01-01",
  endDate: "2026-01-01",
  rentAmount: 1200,
});

const activeLease = makeLease("lease-1", LeaseStatusEnum.ACTIVE);
const expiredLease = makeLease("lease-2", LeaseStatusEnum.EXPIRED);
const pendingLease = makeLease("lease-3", LeaseStatusEnum.PENDING_SIGNATURE);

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

describe("useTenantLeaseLogic", () => {
  const params = Promise.resolve({ cuid: CUID, uid: UID });

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetFilteredLeases.mockResolvedValue({
      items: [activeLease, expiredLease, pendingLease],
    });
  });

  it("starts in loading state", () => {
    const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
      wrapper: makeWrapper(),
    });
    expect(result.current.isLoading).toBe(true);
  });

  it("fetches leases with cuid scoped to tenant", async () => {
    renderHook(() => useTenantLeaseLogic({ params }), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(mockGetFilteredLeases).toHaveBeenCalled());
    expect(mockGetFilteredLeases).toHaveBeenCalledWith(
      CUID,
      expect.objectContaining({ filter: { tenantId: UID } })
    );
  });

  it("returns cuid and uid from params", () => {
    const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
      wrapper: makeWrapper(),
    });
    expect(result.current.cuid).toBe(CUID);
    expect(result.current.uid).toBe(UID);
  });

  describe("after data loads", () => {
    it("exposes all leases", async () => {
      const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.leases).toHaveLength(3);
    });

    it("identifies the active lease", async () => {
      const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.activeLease).toEqual(activeLease);
    });

    it("calculates stats correctly", async () => {
      const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.stats.active).toBe(1);
      expect(result.current.stats.history).toBe(2);
    });

    it("returns all leases when no status filter is set", async () => {
      const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.filteredLeases).toHaveLength(3);
    });
  });

  // ── Status filtering ───────────────────────────────────────────────────────

  describe("status filter", () => {
    it("filters leases by status when statusFilter is set", async () => {
      const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      act(() => {
        result.current.setStatusFilter(LeaseStatusEnum.EXPIRED);
      });

      expect(result.current.filteredLeases).toHaveLength(1);
      expect(result.current.filteredLeases[0].luid).toBe("lease-2");
    });

    it("hasActiveFilter is false when no filter is set", async () => {
      const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.hasActiveFilter).toBe(false);
    });

    it("hasActiveFilter is true when filter is applied", async () => {
      const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      act(() => {
        result.current.setStatusFilter(LeaseStatusEnum.ACTIVE);
      });

      expect(result.current.hasActiveFilter).toBe(true);
    });
  });

  // ── Empty response ─────────────────────────────────────────────────────────

  describe("when no leases are returned", () => {
    beforeEach(() => {
      mockGetFilteredLeases.mockResolvedValue({ items: [] });
    });

    it("activeLease is undefined", async () => {
      const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.activeLease).toBeUndefined();
    });

    it("stats are all zero", async () => {
      const { result } = renderHook(() => useTenantLeaseLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.stats).toEqual({ active: 0, history: 0 });
    });
  });

  // ── Exported constants ─────────────────────────────────────────────────────

  describe("STATUS_OPTIONS", () => {
    it("includes an entry for every LeaseStatusEnum value", () => {
      const optionValues = STATUS_OPTIONS.map((o) => o.value);
      expect(optionValues).toContain(LeaseStatusEnum.ACTIVE);
      expect(optionValues).toContain(LeaseStatusEnum.EXPIRED);
      expect(optionValues).toContain(LeaseStatusEnum.TERMINATED);
    });
  });

  describe("STATUS_BADGE_MAP", () => {
    it("maps ACTIVE to active status", () => {
      expect(STATUS_BADGE_MAP[LeaseStatusEnum.ACTIVE].status).toBe("active");
    });

    it("maps TERMINATED to error status", () => {
      expect(STATUS_BADGE_MAP[LeaseStatusEnum.TERMINATED].status).toBe("error");
    });
  });

  describe("formatLeaseType", () => {
    it("formats MONTH_TO_MONTH correctly", () => {
      expect(formatLeaseType(LeaseTypeEnum.MONTH_TO_MONTH)).toBe(
        "Month-to-Month"
      );
    });

    it("formats FIXED_TERM correctly", () => {
      expect(formatLeaseType(LeaseTypeEnum.FIXED_TERM)).toBe("Fixed Term");
    });
  });
});
