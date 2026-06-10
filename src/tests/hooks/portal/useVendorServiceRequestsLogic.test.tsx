import React from "react";
import { renderHook, act } from "@testing-library/react";
import type { RawMRListItem } from "@services/maintenance";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  useVendorServiceRequestsLogic,
  toListItem,
} from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/service-requests/hooks/useVendorServiceRequestsLogic";

// ── Mocks ────────────────────────────────────────────────────────────────────

const CUID = "client-abc";
const UID = "user-xyz";

const mockUseVendorServiceRequests = jest.fn();
jest.mock(
  "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/service-requests/hooks/useVendorServiceRequests",
  () => ({
    useVendorServiceRequests: (...args: unknown[]) =>
      mockUseVendorServiceRequests(...args),
  })
);

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeRaw = (
  mruid: string,
  status: string,
  overrides: Partial<RawMRListItem> = {}
): RawMRListItem => ({
  _id: `id-${mruid}`,
  mruid,
  cuid: "client-abc",
  title: `Request ${mruid}`,
  category: "plumbing",
  priority: "medium",
  status,
  vendorId: null,
  propertyId: {
    _id: `prop-${mruid}`,
    address: { fullAddress: "123 Main St" },
    title: "Main House",
  },
  scheduledDate: undefined,
  createdAt: "2026-01-01T00:00:00Z",
  ...overrides,
});

const assignedItem = makeRaw("MR-1", "assigned");
const inProgressItem = makeRaw("MR-2", "in_progress");
const completedItem = makeRaw("MR-3", "completed");
const openItem = makeRaw("MR-4", "open");

const mockItems = [assignedItem, inProgressItem, completedItem, openItem];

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

describe("useVendorServiceRequestsLogic", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseVendorServiceRequests.mockReturnValue({
      data: { data: { items: mockItems } },
      isLoading: false,
    });
  });

  it("passes cuid and statusFilter to useVendorServiceRequests", () => {
    renderHook(() => useVendorServiceRequestsLogic(CUID, UID), {
      wrapper: makeWrapper(),
    });
    expect(mockUseVendorServiceRequests).toHaveBeenCalledWith(CUID, undefined);
  });

  it("returns cuid and uid", () => {
    const { result } = renderHook(
      () => useVendorServiceRequestsLogic(CUID, UID),
      {
        wrapper: makeWrapper(),
      }
    );
    expect(result.current.cuid).toBe(CUID);
    expect(result.current.uid).toBe(UID);
  });

  it("exposes isLoading", () => {
    mockUseVendorServiceRequests.mockReturnValue({
      data: null,
      isLoading: true,
    });
    const { result } = renderHook(
      () => useVendorServiceRequestsLogic(CUID, UID),
      {
        wrapper: makeWrapper(),
      }
    );
    expect(result.current.isLoading).toBe(true);
  });

  // ── Stats ──────────────────────────────────────────────────────────────────

  describe("stats", () => {
    it("counts only assigned (not in_progress) as assigned stat", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      expect(result.current.stats.assigned).toBe(1); // only status === "assigned"
    });

    it("counts only in_progress for inProgress stat", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      expect(result.current.stats.inProgress).toBe(1);
    });

    it("counts completed correctly", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      expect(result.current.stats.completed).toBe(1);
    });
  });

  // ── Search filtering ───────────────────────────────────────────────────────

  describe("search filtering", () => {
    it("returns all items when searchQuery is empty", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      expect(result.current.requests).toHaveLength(4);
    });

    it("filters by title (case-insensitive)", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      act(() => result.current.setSearchQuery("MR-1"));
      expect(result.current.requests).toHaveLength(1);
      expect(result.current.requests[0].mruid).toBe("MR-1");
    });

    it("filters by mruid", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      act(() => result.current.setSearchQuery("mr-2"));
      expect(result.current.requests).toHaveLength(1);
      expect(result.current.requests[0].mruid).toBe("MR-2");
    });

    it("returns empty array when no match", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      act(() => result.current.setSearchQuery("nonexistent-xyz"));
      expect(result.current.requests).toHaveLength(0);
    });
  });

  // ── Status filter ──────────────────────────────────────────────────────────

  describe("status filter", () => {
    it("passes statusFilter to useVendorServiceRequests", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      act(() => result.current.setStatusFilter("completed"));
      expect(mockUseVendorServiceRequests).toHaveBeenCalledWith(
        CUID,
        "completed"
      );
    });

    it("hasActiveFilters is false initially", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      expect(result.current.hasActiveFilters).toBe(false);
    });

    it("hasActiveFilters is true when statusFilter is set", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      act(() => result.current.setStatusFilter("open"));
      expect(result.current.hasActiveFilters).toBe(true);
    });

    it("hasActiveFilters is true when searchQuery is set", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      act(() => result.current.setSearchQuery("test"));
      expect(result.current.hasActiveFilters).toBe(true);
    });
  });

  // ── clearFilters ──────────────────────────────────────────────────────────

  describe("clearFilters", () => {
    it("resets statusFilter and searchQuery", () => {
      const { result } = renderHook(
        () => useVendorServiceRequestsLogic(CUID, UID),
        {
          wrapper: makeWrapper(),
        }
      );
      act(() => {
        result.current.setStatusFilter("open");
        result.current.setSearchQuery("query");
      });
      act(() => result.current.clearFilters());

      expect(result.current.statusFilter).toBe("");
      expect(result.current.searchQuery).toBe("");
      expect(result.current.hasActiveFilters).toBe(false);
    });
  });

  // ── Empty data ─────────────────────────────────────────────────────────────

  it("handles missing data gracefully", () => {
    mockUseVendorServiceRequests.mockReturnValue({
      data: null,
      isLoading: false,
    });
    const { result } = renderHook(
      () => useVendorServiceRequestsLogic(CUID, UID),
      {
        wrapper: makeWrapper(),
      }
    );
    expect(result.current.requests).toHaveLength(0);
    expect(result.current.stats).toEqual({
      assigned: 0,
      inProgress: 0,
      invoicePending: 0,
      completed: 0,
    });
  });
});

// ── toListItem ────────────────────────────────────────────────────────────────

describe("toListItem", () => {
  it("maps mruid, title, category, priority, status", () => {
    const raw = makeRaw("MR-99", "open");
    const item = toListItem(raw);
    expect(item.mruid).toBe("MR-99");
    expect(item.title).toBe("Request MR-99");
    expect(item.category).toBe("plumbing");
    expect(item.priority).toBe("medium");
    expect(item.status).toBe("open");
  });

  it("maps vendorName from vendorId when present", () => {
    const raw = makeRaw("MR-1", "assigned", {
      vendorId: {
        firstName: "Jane",
        lastName: "Doe",
      } as RawMRListItem["vendorId"],
    });
    const item = toListItem(raw);
    expect(item.vendorName).toBe("Jane Doe");
  });

  it("sets vendorName to null when vendorId is null", () => {
    const raw = makeRaw("MR-1", "open", { vendorId: null });
    const item = toListItem(raw);
    expect(item.vendorName).toBeNull();
  });

  it("uses fullAddress for propertyAddress", () => {
    const item = toListItem(makeRaw("MR-1", "open"));
    expect(item.propertyAddress).toBe("123 Main St");
  });

  it("falls back to property title when fullAddress is absent", () => {
    const raw = makeRaw("MR-1", "open", {
      propertyId: {
        address: null,
        title: "Blue House",
      } as unknown as RawMRListItem["propertyId"],
    });
    const item = toListItem(raw);
    expect(item.propertyAddress).toBe("Blue House");
  });

  it("uses — when both address and title are absent", () => {
    const raw = makeRaw("MR-1", "open", {
      propertyId: undefined,
    });
    const item = toListItem(raw);
    expect(item.propertyAddress).toBe("—");
  });

  it("passes through scheduledDate", () => {
    const raw = makeRaw("MR-1", "assigned", { scheduledDate: "2026-05-01" });
    const item = toListItem(raw);
    expect(item.scheduledDate).toBe("2026-05-01");
  });
});
