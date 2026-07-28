import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useGetTenantInspections } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/hooks/useGetTenantInspections";

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
    prefetch: jest.fn(),
    pathname: "/",
  }),
  usePathname: () => "/",
  useParams: () => ({}),
  useSearchParams: () => ({
    get: jest.fn(),
    getAll: jest.fn(),
    has: jest.fn(),
    forEach: jest.fn(),
    entries: jest.fn(),
    keys: jest.fn(),
    values: jest.fn(),
    toString: jest.fn(),
    size: 0,
  }),
}));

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

describe("useGetTenantInspections", () => {
  it("returns mock inspection data", async () => {
    const { result } = renderHook(() => useGetTenantInspections("client-1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.inspections.length).toBeGreaterThan(0);
    });
  });

  it("returns pagination info", async () => {
    const { result } = renderHook(() => useGetTenantInspections("client-1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.totalCount).toBeGreaterThan(0);
    });
  });

  it("inspection data has correct shape", async () => {
    const { result } = renderHook(() => useGetTenantInspections("client-1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.inspections.length).toBeGreaterThan(0);
    });

    const first = result.current.inspections[0];
    expect(first).toHaveProperty("iuid");
    expect(first).toHaveProperty("type");
    expect(first).toHaveProperty("status");
    expect(first).toHaveProperty("scheduledDate");
  });
});
