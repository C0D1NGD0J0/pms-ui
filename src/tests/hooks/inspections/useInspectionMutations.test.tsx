import React from "react";
import { inspectionService } from "@services/inspection";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  useApproveInspection,
  useRejectInspection,
  useCancelInspection,
} from "@app/(protectedRoutes)/inspections/[cuid]/[iuid]/hooks/mutations/useInspectionActions";

const mockSuccess = jest.fn();
const mockOpenNotification = jest.fn();

jest.mock("@services/inspection", () => ({
  inspectionService: {
    approveInspection: jest.fn(),
    disputeInspection: jest.fn(),
    cancelInspection: jest.fn(),
  },
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    message: { success: mockSuccess, error: jest.fn() },
    openNotification: mockOpenNotification,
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
  beforeEach(() => jest.clearAllMocks());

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

  it("calls inspectionService.approveInspection and shows success notification", async () => {
    (inspectionService.approveInspection as jest.Mock).mockResolvedValue({
      data: { success: true },
    });

    const { result } = renderHook(() => useApproveInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({ iuid: "ins-001" });
    });

    await waitFor(() => {
      expect(mockSuccess).toHaveBeenCalledWith(
        "Inspection approved successfully"
      );
    });

    expect(inspectionService.approveInspection).toHaveBeenCalledWith(
      TEST_CUID,
      "ins-001",
      undefined
    );
  });

  it("passes refundAmount when provided", async () => {
    (inspectionService.approveInspection as jest.Mock).mockResolvedValue({
      data: { success: true },
    });

    const { result } = renderHook(() => useApproveInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({ iuid: "ins-001", refundAmount: 750 });
    });

    await waitFor(() => {
      expect(inspectionService.approveInspection).toHaveBeenCalledWith(
        TEST_CUID,
        "ins-001",
        750
      );
    });
  });

  it("shows error notification on failure", async () => {
    (inspectionService.approveInspection as jest.Mock).mockRejectedValue({
      response: { data: { message: "Not authorized" } },
    });

    const { result } = renderHook(() => useApproveInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({ iuid: "ins-001" });
    });

    await waitFor(() => {
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Approval Failed",
        expect.stringContaining("Not authorized")
      );
    });
  });

  it("falls back to default error message", async () => {
    (inspectionService.approveInspection as jest.Mock).mockRejectedValue({});

    const { result } = renderHook(() => useApproveInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({ iuid: "ins-001" });
    });

    await waitFor(() => {
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Approval Failed",
        expect.any(String)
      );
    });
  });
});

describe("useRejectInspection", () => {
  beforeEach(() => jest.clearAllMocks());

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

  it("calls inspectionService.disputeInspection with formatted notes", async () => {
    (inspectionService.disputeInspection as jest.Mock).mockResolvedValue({
      data: { success: true },
    });

    const { result } = renderHook(() => useRejectInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        iuid: "ins-001",
        disputeNotes: "Incomplete report",
      });
    });

    await waitFor(() => {
      expect(mockSuccess).toHaveBeenCalledWith("Inspection rejected");
    });

    expect(inspectionService.disputeInspection).toHaveBeenCalledWith(
      TEST_CUID,
      "ins-001",
      {
        disputeNotes: {
          text: "Incomplete report",
          html: "Incomplete report",
        },
      }
    );
  });

  it("shows error notification on failure", async () => {
    (inspectionService.disputeInspection as jest.Mock).mockRejectedValue({
      message: "Rejection failed",
    });

    const { result } = renderHook(() => useRejectInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        iuid: "ins-001",
        disputeNotes: "Bad report",
      });
    });

    await waitFor(() => {
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Rejection Failed",
        expect.any(String)
      );
    });
  });
});

describe("useCancelInspection", () => {
  beforeEach(() => jest.clearAllMocks());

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

  it("calls inspectionService.cancelInspection and shows success notification", async () => {
    (inspectionService.cancelInspection as jest.Mock).mockResolvedValue({
      data: { success: true },
    });

    const { result } = renderHook(() => useCancelInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({ iuid: "ins-001" });
    });

    await waitFor(() => {
      expect(mockSuccess).toHaveBeenCalledWith("Inspection cancelled");
    });

    expect(inspectionService.cancelInspection).toHaveBeenCalledWith(
      TEST_CUID,
      "ins-001"
    );
  });

  it("shows error notification on failure", async () => {
    (inspectionService.cancelInspection as jest.Mock).mockRejectedValue({});

    const { result } = renderHook(() => useCancelInspection(TEST_CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({ iuid: "ins-001" });
    });

    await waitFor(() => {
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Cancellation Failed",
        expect.any(String)
      );
    });
  });
});
