import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useGetInspection } from "@app/(protectedRoutes)/inspections/[cuid]/[iuid]/hooks/queries/useGetInspection";

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const QueryWrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  QueryWrapper.displayName = "QueryWrapper";
  return QueryWrapper;
};

describe("useGetInspection", () => {
  it("returns a single inspection", async () => {
    const { result } = renderHook(
      () => useGetInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toBeDefined();
    expect(result.current.data?.iuid).toBe("ins-001");
    expect(result.current.data?.cuid).toBe("client-1");
  });

  it("inspection has rooms array", async () => {
    const { result } = renderHook(
      () => useGetInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(Array.isArray(result.current.data?.rooms)).toBe(true);
    expect(result.current.data!.rooms.length).toBeGreaterThan(0);

    const firstRoom = result.current.data!.rooms[0];
    expect(firstRoom).toHaveProperty("name");
    expect(firstRoom).toHaveProperty("condition");
    expect(firstRoom).toHaveProperty("items");
  });

  it("returns isLoading initially", () => {
    const { result } = renderHook(
      () => useGetInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    // On first render, the query should be in a loading state
    expect(result.current.isLoading).toBe(true);
  });
});
