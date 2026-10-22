import React from "react";
import { propertyUnitService } from "@services/index";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useGetPropertyUnits } from "@app/(protectedRoutes)/properties/[cuid]/hooks/queries/useGetPropertyUnits";

jest.mock("@services/index", () => ({
  propertyUnitService: { getPropertyUnits: jest.fn() },
}));

const mockGetPropertyUnits = propertyUnitService.getPropertyUnits as jest.Mock;

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

// The API's pagination (paginateResult) reports the page as currentPage, not page
const pageOf = (currentPage: number, totalPages: number) => ({
  items: [{ puid: `unit-${currentPage}` }],
  pagination: { total: totalPages, perPage: 1, totalPages, currentPage },
});

describe("useGetPropertyUnits — loading more units", () => {
  it("offers the next page while the API reports more", async () => {
    mockGetPropertyUnits.mockResolvedValue(pageOf(1, 3));

    const { result } = renderHook(
      () => useGetPropertyUnits("CUID1", "PID1", { limit: 1, page: 1 }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);
  });

  it("stops on the last page", async () => {
    mockGetPropertyUnits.mockResolvedValue(pageOf(3, 3));

    const { result } = renderHook(
      () => useGetPropertyUnits("CUID1", "PID1", { limit: 1, page: 1 }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(false);
  });
});
