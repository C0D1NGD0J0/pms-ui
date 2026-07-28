import React from "react";
import { inspectionService } from "@services/inspection";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  useTenantAcknowledgeInspection,
  useTenantDisputeInspection,
  useTenantSubmitInspection,
  useTenantSaveDraft,
} from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/hooks/mutations/useTenantInspectionMutations";

const mockSuccess = jest.fn();
const mockError = jest.fn();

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
    message: { success: mockSuccess, error: mockError },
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
  beforeEach(() => jest.clearAllMocks());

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

  it("calls inspectionService.updateInspection and shows success notification", async () => {
    (inspectionService.updateInspection as jest.Mock).mockResolvedValue({
      data: { success: true },
    });

    const { result } = renderHook(() => useTenantSaveDraft(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        iuid: "ins-001",
        data: { rooms: [] } as any,
      });
    });

    await waitFor(() => {
      expect(mockSuccess).toHaveBeenCalledWith("Draft saved successfully");
    });

    expect(inspectionService.updateInspection).toHaveBeenCalledWith(
      TEST_CUID,
      "ins-001",
      { rooms: [] }
    );
  });

  it("shows error notification on failure", async () => {
    (inspectionService.updateInspection as jest.Mock).mockRejectedValue({
      response: { data: { message: "Server error" } },
    });

    const { result } = renderHook(() => useTenantSaveDraft(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        iuid: "ins-001",
        data: { rooms: [] } as any,
      });
    });

    await waitFor(() => {
      expect(mockError).toHaveBeenCalledWith("Server error");
    });
  });
});

describe("useTenantSubmitInspection", () => {
  beforeEach(() => jest.clearAllMocks());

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

  it("calls inspectionService.submitInspection and shows success notification", async () => {
    (inspectionService.submitInspection as jest.Mock).mockResolvedValue({
      data: { success: true },
    });

    const { result } = renderHook(() => useTenantSubmitInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({ iuid: "ins-001" });
    });

    await waitFor(() => {
      expect(mockSuccess).toHaveBeenCalledWith(
        "Inspection submitted successfully"
      );
    });

    expect(inspectionService.submitInspection).toHaveBeenCalledWith(
      TEST_CUID,
      "ins-001"
    );
  });

  it("shows error notification on failure", async () => {
    (inspectionService.submitInspection as jest.Mock).mockRejectedValue({
      message: "Network error",
    });

    const { result } = renderHook(() => useTenantSubmitInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({ iuid: "ins-001" });
    });

    await waitFor(() => {
      expect(mockError).toHaveBeenCalledWith("Network error");
    });
  });
});

describe("useTenantAcknowledgeInspection", () => {
  beforeEach(() => jest.clearAllMocks());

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

  it("calls inspectionService.acknowledgeInspection and shows success notification", async () => {
    (inspectionService.acknowledgeInspection as jest.Mock).mockResolvedValue({
      data: { success: true },
    });

    const { result } = renderHook(
      () => useTenantAcknowledgeInspection(TEST_CUID),
      { wrapper: createWrapper() }
    );

    act(() => {
      result.current.mutate({ iuid: "ins-001" });
    });

    await waitFor(() => {
      expect(mockSuccess).toHaveBeenCalledWith("Inspection acknowledged");
    });

    expect(inspectionService.acknowledgeInspection).toHaveBeenCalledWith(
      TEST_CUID,
      "ins-001"
    );
  });

  it("falls back to default error message", async () => {
    (inspectionService.acknowledgeInspection as jest.Mock).mockRejectedValue(
      {}
    );

    const { result } = renderHook(
      () => useTenantAcknowledgeInspection(TEST_CUID),
      { wrapper: createWrapper() }
    );

    act(() => {
      result.current.mutate({ iuid: "ins-001" });
    });

    await waitFor(() => {
      expect(mockError).toHaveBeenCalledWith(
        "Failed to acknowledge inspection"
      );
    });
  });
});

describe("useTenantDisputeInspection", () => {
  beforeEach(() => jest.clearAllMocks());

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

  it("calls inspectionService.disputeInspection and shows success notification", async () => {
    (inspectionService.disputeInspection as jest.Mock).mockResolvedValue({
      data: { success: true },
    });

    const { result } = renderHook(() => useTenantDisputeInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    const disputeData = {
      disputeNotes: { text: "I disagree", html: "I disagree" },
    };

    act(() => {
      result.current.mutate({ iuid: "ins-001", data: disputeData });
    });

    await waitFor(() => {
      expect(mockSuccess).toHaveBeenCalledWith(
        "Dispute submitted successfully"
      );
    });

    expect(inspectionService.disputeInspection).toHaveBeenCalledWith(
      TEST_CUID,
      "ins-001",
      disputeData
    );
  });

  it("shows error notification on failure", async () => {
    (inspectionService.disputeInspection as jest.Mock).mockRejectedValue({
      response: { data: { message: "Invalid dispute" } },
    });

    const { result } = renderHook(() => useTenantDisputeInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        iuid: "ins-001",
        data: { disputeNotes: { text: "x", html: "x" } },
      });
    });

    await waitFor(() => {
      expect(mockError).toHaveBeenCalledWith("Invalid dispute");
    });
  });
});
