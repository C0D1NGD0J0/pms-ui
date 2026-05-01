import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useMaintenanceList } from "@app/(protectedRoutes)/service_requests/[cuid]/hooks/useMaintenanceList";

// ── Mock the service ──────────────────────────────────────────────────────────

jest.mock("@services/maintenance", () => ({
  maintenanceService: {
    listRequests: jest.fn(),
    getStats: jest.fn(),
  },
  rawToListItem: jest.fn((item) => item),
}));

import { maintenanceService } from "@services/maintenance";

const mockListRequests = maintenanceService.listRequests as jest.Mock;
const mockGetStats = maintenanceService.getStats as jest.Mock;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const mockItems = [
  {
    mruid: "MR-001",
    cuid: "cuid-1",
    title: "Leaking faucet",
    category: "plumbing",
    priority: "high",
    status: "open",
    propertyAddress: "123 Main St",
    vendorName: null,
    createdAt: "2026-03-20T09:00:00Z",
  },
  {
    mruid: "MR-002",
    cuid: "cuid-1",
    title: "Broken HVAC",
    category: "hvac",
    priority: "urgent",
    status: "in_progress",
    propertyAddress: "55 Oak Ave",
    vendorName: "CoolAir Services",
    createdAt: "2026-03-22T14:30:00Z",
  },
];

const mockStats = {
  total: 2,
  open: 1,
  inProgress: 1,
  completed: 0,
  cancelled: 0,
  pending: 0,
  pendingInvoices: 0,
  byCategory: {},
  byPriority: {},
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

describe("useMaintenanceList", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockListRequests.mockResolvedValue({
      data: {
        items: mockItems,
        pagination: { total: 2, page: 1, limit: 10, pages: 1 },
      },
    });
    mockGetStats.mockResolvedValue({ data: mockStats });
  });

  it("starts in loading state and resolves to data", async () => {
    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    // Initially loading
    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.requests).toHaveLength(2);
    expect(result.current.stats?.total).toBe(2);
  });

  it("exposes filter state and setters", () => {
    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    expect(result.current.statusFilter).toBe("");
    expect(result.current.priorityFilter).toBe("");
    expect(result.current.categoryFilter).toBe("");
    expect(result.current.searchQuery).toBe("");
    expect(typeof result.current.handleStatusFilter).toBe("function");
    expect(typeof result.current.handlePriorityFilter).toBe("function");
    expect(typeof result.current.handleCategoryFilter).toBe("function");
    expect(typeof result.current.handleSearch).toBe("function");
  });

  it("updates statusFilter state when handleStatusFilter is called", () => {
    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    act(() => {
      result.current.handleStatusFilter("open");
    });

    expect(result.current.statusFilter).toBe("open");
  });

  it("updates priorityFilter state when handlePriorityFilter is called", () => {
    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    act(() => {
      result.current.handlePriorityFilter("urgent");
    });

    expect(result.current.priorityFilter).toBe("urgent");
  });

  it("updates categoryFilter state when handleCategoryFilter is called", () => {
    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    act(() => {
      result.current.handleCategoryFilter("plumbing");
    });

    expect(result.current.categoryFilter).toBe("plumbing");
  });

  it("client-side search filters requests by title", async () => {
    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.handleSearch({
        target: { value: "faucet" },
      } as React.ChangeEvent<HTMLInputElement>);
    });

    expect(
      result.current.requests.every((r) =>
        r.title.toLowerCase().includes("faucet")
      )
    ).toBe(true);
  });

  it("client-side search filters requests by mruid", async () => {
    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.handleSearch({
        target: { value: "MR-001" },
      } as React.ChangeEvent<HTMLInputElement>);
    });

    expect(result.current.requests).toHaveLength(1);
    expect(result.current.requests[0].mruid).toBe("MR-001");
  });

  it("passes status filter to listRequests query key when filter changes", async () => {
    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.handleStatusFilter("open");
    });

    await waitFor(() => {
      expect(mockListRequests).toHaveBeenCalledWith(
        "cuid-1",
        expect.objectContaining({ status: "open" })
      );
    });
  });
});
