import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useMaintenanceRequests as useMaintenanceList } from "@hooks/useMaintenanceRequests";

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
        pagination: {
          total: 2,
          perPage: 20,
          totalPages: 1,
          currentPage: 1,
          hasMoreResource: false,
        },
      },
    });
    mockGetStats.mockResolvedValue({ data: mockStats });
  });

  it("sends the search term to the server instead of filtering the loaded page", async () => {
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

    expect(result.current.searchQuery).toBe("faucet");
    await waitFor(() => {
      expect(mockListRequests).toHaveBeenLastCalledWith(
        "cuid-1",
        expect.objectContaining({ search: "faucet", page: 1 })
      );
    });
  });

  it("requests the first page with a page size and exposes the server total", async () => {
    mockListRequests.mockResolvedValue({
      data: {
        items: mockItems,
        pagination: {
          total: 45,
          perPage: 20,
          totalPages: 3,
          currentPage: 1,
          hasMoreResource: true,
        },
      },
    });

    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockListRequests).toHaveBeenCalledWith(
      "cuid-1",
      expect.objectContaining({ page: 1, limit: 20 })
    );
    expect(result.current.totalCount).toBe(45);
    expect(result.current.pagination).toEqual({ page: 1, limit: 20 });
  });

  it("fetches the next page from the server on page change", async () => {
    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.handlePageChange(2);
    });

    expect(result.current.pagination.page).toBe(2);
    await waitFor(() => {
      expect(mockListRequests).toHaveBeenLastCalledWith(
        "cuid-1",
        expect.objectContaining({ page: 2, limit: 20 })
      );
    });
  });

  it("returns to the first page when a filter changes", async () => {
    const { result } = renderHook(() => useMaintenanceList("cuid-1"), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.handlePageChange(3);
    });
    act(() => {
      result.current.handlePriorityFilter("urgent");
    });

    expect(result.current.pagination.page).toBe(1);
    await waitFor(() => {
      expect(mockListRequests).toHaveBeenLastCalledWith(
        "cuid-1",
        expect.objectContaining({ priority: "urgent", page: 1 })
      );
    });
  });
});
