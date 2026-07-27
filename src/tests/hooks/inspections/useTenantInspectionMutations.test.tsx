import React from "react";
import { renderHook } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  useTenantAcknowledgeInspection,
  useTenantDisputeInspection,
  useTenantSubmitInspection,
  useTenantSaveDraft,
} from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/hooks/mutations/useTenantInspectionMutations";

jest.mock("@services/inspection", () => ({
  inspectionService: {
    updateInspection: jest.fn(),
    submitInspection: jest.fn(),
    acknowledgeInspection: jest.fn(),
    disputeInspection: jest.fn(),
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

describe("useTenantSaveDraft", () => {
  it("returns a mutate function", () => {
    const { result } = renderHook(() => useTenantSaveDraft(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(typeof result.current.mutate).toBe("function");
  });

  it("has isPending state", () => {
    const { result } = renderHook(() => useTenantSaveDraft(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(result.current.isPending).toBe(false);
  });
});

describe("useTenantSubmitInspection", () => {
  it("returns a mutate function", () => {
    const { result } = renderHook(() => useTenantSubmitInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(typeof result.current.mutate).toBe("function");
  });

  it("has isPending state", () => {
    const { result } = renderHook(() => useTenantSubmitInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(result.current.isPending).toBe(false);
  });
});

describe("useTenantAcknowledgeInspection", () => {
  it("returns a mutate function", () => {
    const { result } = renderHook(
      () => useTenantAcknowledgeInspection(TEST_CUID),
      { wrapper: createWrapper() }
    );

    expect(typeof result.current.mutate).toBe("function");
  });

  it("has isPending state", () => {
    const { result } = renderHook(
      () => useTenantAcknowledgeInspection(TEST_CUID),
      { wrapper: createWrapper() }
    );

    expect(result.current.isPending).toBe(false);
  });
});

describe("useTenantDisputeInspection", () => {
  it("returns a mutate function", () => {
    const { result } = renderHook(() => useTenantDisputeInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(typeof result.current.mutate).toBe("function");
  });

  it("has isPending state", () => {
    const { result } = renderHook(() => useTenantDisputeInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    expect(result.current.isPending).toBe(false);
  });
});
