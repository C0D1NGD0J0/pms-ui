import React from "react";
import { act } from "@testing-library/react";
import { leaseService } from "@services/lease";
import { renderHook, waitFor } from "@testing-library/react";
import { EventTypes, events } from "@services/events/eventSystem";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  useGetLeaseStats,
  useGetAllLeases,
} from "@app/(protectedRoutes)/leases/[cuid]/hooks/useGetAllLeases";

jest.mock("@services/lease");
const mockLeaseService = leaseService as jest.Mocked<typeof leaseService>;

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  const QueryWrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  QueryWrapper.displayName = "QueryWrapper";
  return QueryWrapper;
};

describe("useGetAllLeases", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return empty array when no leases", async () => {
    mockLeaseService.getFilteredLeases.mockResolvedValue({
      data: { data: [], pagination: { total: 0, page: 1, limit: 5 } },
    } as any);

    const { result } = renderHook(() => useGetAllLeases("client-123"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.leases).toEqual([]);
    });

    expect(result.current.totalCount).toBe(0);
  });
});

describe("useGetLeaseStats", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should not fetch when cuid is empty", () => {
    renderHook(() => useGetLeaseStats(""), {
      wrapper: createWrapper(),
    });

    expect(mockLeaseService.getLeaseStats).not.toHaveBeenCalled();
  });
});

describe("LEASE_UPDATED SSE integration", () => {
  const TEST_CUID = "sse-client-001";
  const sseEventPayload = { luid: "LEASE-SSE-001", status: "active" };

  beforeEach(() => {
    jest.clearAllMocks();
    // Ensure the real event system starts clean so subscriptions from
    // previous tests do not bleed in.
    events.clearAllHandlers();

    mockLeaseService.getFilteredLeases.mockResolvedValue({
      data: { data: [], pagination: { total: 0, page: 1, limit: 10 } },
    } as any);

    mockLeaseService.getLeaseStats.mockResolvedValue({
      data: {},
    } as any);
  });

  afterEach(() => {
    events.clearAllHandlers();
  });

  it("invalidates getFilteredLeases query when LEASE_UPDATED event fires", async () => {
    renderHook(() => useGetAllLeases(TEST_CUID), {
      wrapper: createWrapper(),
    });

    // Wait for the initial fetch to complete so the subscription is active.
    await waitFor(() => {
      expect(mockLeaseService.getFilteredLeases).toHaveBeenCalledTimes(1);
    });

    // Fire the SSE-sourced event via the real event bus.
    act(() => {
      events.publish(EventTypes.LEASE_UPDATED, sseEventPayload);
    });

    // React Query should refetch getFilteredLeases after the cache is invalidated.
    await waitFor(() => {
      expect(mockLeaseService.getFilteredLeases).toHaveBeenCalledTimes(2);
    });
  });

  it("invalidates getLeaseStats query when LEASE_UPDATED event fires", async () => {
    mockLeaseService.getLeaseStats.mockResolvedValue({
      data: { leasesByStatus: { active: 5 } },
    } as any);

    // Both hooks must be mounted so that the stats query is active and React
    // Query will refetch it after the cache is invalidated by useGetAllLeases.
    renderHook(
      () => {
        useGetAllLeases(TEST_CUID);
        useGetLeaseStats(TEST_CUID);
      },
      {
        wrapper: createWrapper(),
      }
    );

    // Wait for initial fetches of both queries.
    await waitFor(() => {
      expect(mockLeaseService.getFilteredLeases).toHaveBeenCalledTimes(1);
      expect(mockLeaseService.getLeaseStats).toHaveBeenCalledTimes(1);
    });

    act(() => {
      events.publish(EventTypes.LEASE_UPDATED, sseEventPayload);
    });

    // The stats query key is also invalidated by useGetAllLeases on LEASE_UPDATED.
    await waitFor(() => {
      expect(mockLeaseService.getLeaseStats).toHaveBeenCalledTimes(2);
    });
  });
});
