import { renderHook, act } from "@testing-library/react";
import { useMaintenanceList } from "@app/(protectedRoutes)/service_requests/[cuid]/hooks/useMaintenanceList";

describe("useMaintenanceList", () => {
  const CUID = "client-abc123";
  console.log(CUID);
  it("returns all requests and stats with no active filters", () => {
    const { result } = renderHook(() => useMaintenanceList());

    expect(result.current.requests).toHaveLength(8);
    expect(result.current.stats.total).toBe(54);
    expect(result.current.isLoading).toBe(false);
  });

  it("filters by status", () => {
    const { result } = renderHook(() => useMaintenanceList());

    act(() => {
      result.current.handleStatusFilter("open");
    });

    expect(result.current.requests.every((r) => r.status === "open")).toBe(
      true
    );
    expect(result.current.requests.length).toBeGreaterThan(0);
  });

  it("filters by priority", () => {
    const { result } = renderHook(() => useMaintenanceList());

    act(() => {
      result.current.handlePriorityFilter("urgent");
    });

    expect(result.current.requests.every((r) => r.priority === "urgent")).toBe(
      true
    );
    expect(result.current.requests.length).toBeGreaterThan(0);
  });

  it("filters by category", () => {
    const { result } = renderHook(() => useMaintenanceList());

    act(() => {
      result.current.handleCategoryFilter("plumbing");
    });

    expect(
      result.current.requests.every((r) => r.category === "plumbing")
    ).toBe(true);
    expect(result.current.requests).toHaveLength(1);
  });

  it("searches by title (case-insensitive)", () => {
    const { result } = renderHook(() => useMaintenanceList());

    act(() => {
      result.current.handleSearch("faucet");
    });

    expect(result.current.requests).toHaveLength(1);
    expect(result.current.requests[0].mruid).toBe("MR-ABC123XY");
  });

  it("searches by mruid (case-insensitive)", () => {
    const { result } = renderHook(() => useMaintenanceList());

    act(() => {
      result.current.handleSearch("mr-def456");
    });

    expect(result.current.requests).toHaveLength(1);
    expect(result.current.requests[0].mruid).toBe("MR-DEF456ZZ");
  });

  it("returns empty array when search matches nothing", () => {
    const { result } = renderHook(() => useMaintenanceList());

    act(() => {
      result.current.handleSearch("zzz-no-match-xyz");
    });

    expect(result.current.requests).toHaveLength(0);
  });

  it("combines status and priority filters", () => {
    const { result } = renderHook(() => useMaintenanceList());

    act(() => {
      result.current.handleStatusFilter("open");
      result.current.handlePriorityFilter("urgent");
    });

    expect(
      result.current.requests.every(
        (r) => r.status === "open" && r.priority === "urgent"
      )
    ).toBe(true);
  });

  it("resets to all results when filter is cleared", () => {
    const { result } = renderHook(() => useMaintenanceList());

    act(() => {
      result.current.handleStatusFilter("completed");
    });

    const completedCount = result.current.requests.length;
    expect(completedCount).toBeLessThan(8);

    act(() => {
      result.current.handleStatusFilter("");
    });

    expect(result.current.requests).toHaveLength(8);
  });

  it("exposes all filter state and setters", () => {
    const { result } = renderHook(() => useMaintenanceList());

    expect(result.current.statusFilter).toBe("");
    expect(result.current.priorityFilter).toBe("");
    expect(result.current.categoryFilter).toBe("");
    expect(result.current.searchQuery).toBe("");
    expect(typeof result.current.handleStatusFilter).toBe("function");
    expect(typeof result.current.handlePriorityFilter).toBe("function");
    expect(typeof result.current.handleCategoryFilter).toBe("function");
    expect(typeof result.current.handleSearch).toBe("function");
  });
});
