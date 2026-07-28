import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useGetTenantInspection } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/hooks/queries/useGetTenantInspection";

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

describe("useGetTenantInspection", () => {
  it("returns a single inspection", async () => {
    const { result } = renderHook(
      () => useGetTenantInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toBeDefined();
    expect(result.current.data?.iuid).toBe("ins-001");
    expect(result.current.data?.cuid).toBe("client-1");
  });

  it("inspection has rooms array with correct structure", async () => {
    const { result } = renderHook(
      () => useGetTenantInspection("client-1", "ins-001"),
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
      () => useGetTenantInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    expect(result.current.isLoading).toBe(true);
  });

  it("does not fetch when cuid is empty", async () => {
    const { result } = renderHook(() => useGetTenantInspection("", "ins-001"), {
      wrapper: createWrapper(),
    });

    // Should remain in non-loading state because enabled is false
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it("does not fetch when iuid is empty", async () => {
    const { result } = renderHook(
      () => useGetTenantInspection("client-1", ""),
      { wrapper: createWrapper() }
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it("inspection has populated property and tenant info", async () => {
    const { result } = renderHook(
      () => useGetTenantInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    const inspection = result.current.data!;
    expect(inspection.propertyId).toHaveProperty("title");
    expect(inspection.tenantId).toHaveProperty("firstName");
    expect(inspection.inspectorId).toHaveProperty("email");
  });
});
