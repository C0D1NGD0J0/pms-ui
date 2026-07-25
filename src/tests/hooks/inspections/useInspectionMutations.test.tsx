import React from "react";
import { renderHook } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  useApproveInspection,
  useRejectInspection,
  useCancelInspection,
} from "@app/(protectedRoutes)/inspections/[cuid]/[iuid]/hooks/mutations/useInspectionActions";

jest.mock("@services/inspection", () => ({
  inspectionService: {
    approveInspection: jest.fn(),
    disputeInspection: jest.fn(),
    cancelInspection: jest.fn(),
  },
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    message: { success: jest.fn(), error: jest.fn() },
    openNotification: jest.fn(),
  }),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const QueryWrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  QueryWrapper.displayName = "QueryWrapper";
  return QueryWrapper;
};

const TEST_CUID = "client-001";

describe("useApproveInspection", () => {
  it("returns a mutate function", () => {
    const { result } = renderHook(() => useApproveInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(typeof result.current.mutate).toBe("function");
  });

  it("has isPending state", () => {
    const { result } = renderHook(() => useApproveInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(result.current.isPending).toBe(false);
  });
});

describe("useRejectInspection", () => {
  it("returns a mutate function", () => {
    const { result } = renderHook(() => useRejectInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(typeof result.current.mutate).toBe("function");
  });

  it("has isPending state", () => {
    const { result } = renderHook(() => useRejectInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(result.current.isPending).toBe(false);
  });
});

describe("useCancelInspection", () => {
  it("returns a mutate function", () => {
    const { result } = renderHook(() => useCancelInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(typeof result.current.mutate).toBe("function");
  });

  it("has isPending state", () => {
    const { result } = renderHook(() => useCancelInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(result.current.isPending).toBe(false);
  });
});
