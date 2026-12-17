import React from "react";
import { leaseService } from "@services/lease";
import { renderHook, waitFor } from "@testing-library/react";
import { useTenantActiveLease } from "@hooks/useTenantActiveLease";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

jest.mock("@services/lease", () => ({
  leaseService: { getFilteredLeases: jest.fn() },
}));

const mockGetLeases = leaseService.getFilteredLeases as jest.Mock;

const renderLease = (enabled = true, client = new QueryClient()) => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useTenantActiveLease("C1", "U1", enabled), {
    wrapper,
  });
};

describe("useTenantActiveLease", () => {
  beforeEach(() => mockGetLeases.mockReset());

  it("returns the tenant's leases and picks the active one", async () => {
    mockGetLeases.mockResolvedValue({
      items: [
        { luid: "L-old", status: "expired" },
        { luid: "L-now", status: "active" },
      ],
    });
    const { result } = renderLease();

    await waitFor(() => expect(result.current.activeLease?.luid).toBe("L-now"));
    expect(result.current.leases).toHaveLength(2);
    expect(mockGetLeases).toHaveBeenCalledWith("C1", {
      filter: { tenantId: "U1" },
    });
  });

  it("shares one cached request between pages", async () => {
    mockGetLeases.mockResolvedValue({ items: [] });
    // The app's client keeps queries fresh for a couple of minutes
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 2 * 60 * 1000 } },
    });
    const first = renderLease(true, client);
    await waitFor(() => expect(first.result.current.isLoading).toBe(false));

    renderLease(true, client);

    expect(mockGetLeases).toHaveBeenCalledTimes(1);
  });

  it("doesn't fetch when disabled", () => {
    const { result } = renderLease(false);

    expect(mockGetLeases).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.activeLease).toBeUndefined();
  });
});
