import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useMaintenanceRequest } from "@app/(protectedRoutes)/service_requests/[cuid]/hooks/useMaintenanceRequest";

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));

jest.mock("@services/maintenance", () => ({
  maintenanceService: {
    getRequest: jest.fn(),
    assignVendor: jest.fn(),
    respondToAssignment: jest.fn(),
    submitWorkOrder: jest.fn(),
    reviewWorkOrder: jest.fn(),
    markWorkDone: jest.fn(),
    finalizeCompletion: jest.fn(),
    submitInvoice: jest.fn(),
    reviewInvoice: jest.fn(),
    cancelRequest: jest.fn(),
  },
}));

import { maintenanceService } from "@services/maintenance";

const mockGetRequest = maintenanceService.getRequest as jest.Mock;
const mockAssignVendor = maintenanceService.assignVendor as jest.Mock;
const mockRespondToAssignment =
  maintenanceService.respondToAssignment as jest.Mock;
const mockSubmitWorkOrder = maintenanceService.submitWorkOrder as jest.Mock;
const mockReviewWorkOrder = maintenanceService.reviewWorkOrder as jest.Mock;
const mockMarkWorkDone = maintenanceService.markWorkDone as jest.Mock;
const mockFinalizeCompletion =
  maintenanceService.finalizeCompletion as jest.Mock;
const mockSubmitInvoice = maintenanceService.submitInvoice as jest.Mock;
const mockReviewInvoice = maintenanceService.reviewInvoice as jest.Mock;
const mockCancelRequest = maintenanceService.cancelRequest as jest.Mock;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const CUID = "cuid-1";
const MRUID = "MR-ABC123";

const mockRequest = {
  mruid: MRUID,
  cuid: CUID,
  title: "Leaking faucet",
  category: "plumbing",
  priority: "high",
  status: "open",
  createdAt: "2026-03-20T09:00:00Z",
};

// ── Wrapper ───────────────────────────────────────────────────────────────────

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
  Wrapper.displayName = "QueryWrapper";
  return Wrapper;
}

function makeWrapperWithClient() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
  Wrapper.displayName = "QueryWrapper";
  return { client, Wrapper };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("useMaintenanceRequest", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetRequest.mockResolvedValue({ data: mockRequest });
  });

  // ── Initial state ──────────────────────────────────────────────────────────

  describe("initial state", () => {
    it("starts in loading state and resolves to data", async () => {
      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.request?.mruid).toBe(MRUID);
    });

    it("exposes all action functions", async () => {
      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(typeof result.current.assignVendor).toBe("function");
      expect(typeof result.current.acceptAssignment).toBe("function");
      expect(typeof result.current.declineAssignment).toBe("function");
      expect(typeof result.current.submitWorkOrder).toBe("function");
      expect(typeof result.current.reviewWorkOrder).toBe("function");
      expect(typeof result.current.markWorkDone).toBe("function");
      expect(typeof result.current.finalizeCompletion).toBe("function");
      expect(typeof result.current.submitInvoice).toBe("function");
      expect(typeof result.current.approveInvoice).toBe("function");
      expect(typeof result.current.rejectInvoice).toBe("function");
      expect(typeof result.current.cancelRequest).toBe("function");
    });
  });

  // ── assignVendor ───────────────────────────────────────────────────────────

  describe("assignVendor", () => {
    it("calls assignVendor service with mapped vuid field", async () => {
      mockAssignVendor.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.assignVendor({
          vendorId: "ven-001",
          scheduledDate: "2026-05-01",
          estimatedCost: 250,
        });
      });

      expect(mockAssignVendor).toHaveBeenCalledWith(CUID, MRUID, {
        vuid: "ven-001",
        scheduledDate: "2026-05-01",
        estimatedCost: 250,
      });
    });
  });

  // ── acceptAssignment ───────────────────────────────────────────────────────

  describe("acceptAssignment", () => {
    it("calls respondToAssignment with action:accept", async () => {
      mockRespondToAssignment.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.acceptAssignment({ action: "accept" });
      });

      expect(mockRespondToAssignment).toHaveBeenCalledWith(
        CUID,
        MRUID,
        expect.objectContaining({ action: "accept" })
      );
    });
  });

  // ── declineAssignment ──────────────────────────────────────────────────────

  describe("declineAssignment", () => {
    it("calls respondToAssignment with action:decline and reason", async () => {
      mockRespondToAssignment.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.declineAssignment({ reason: "Not available" });
      });

      expect(mockRespondToAssignment).toHaveBeenCalledWith(CUID, MRUID, {
        action: "decline",
        reason: "Not available",
      });
    });
  });

  // ── submitWorkOrder ────────────────────────────────────────────────────────

  describe("submitWorkOrder", () => {
    it("calls submitWorkOrder service with payload", async () => {
      mockSubmitWorkOrder.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.submitWorkOrder({
          scope: "Replace faucet cartridge",
          estimatedCostInCents: 18500,
        });
      });

      expect(mockSubmitWorkOrder).toHaveBeenCalledWith(CUID, MRUID, {
        scope: "Replace faucet cartridge",
        estimatedCostInCents: 18500,
      });
    });
  });

  // ── reviewWorkOrder ────────────────────────────────────────────────────────

  describe("reviewWorkOrder", () => {
    it("calls reviewWorkOrder service with approve action", async () => {
      mockReviewWorkOrder.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.reviewWorkOrder({ action: "approve" });
      });

      expect(mockReviewWorkOrder).toHaveBeenCalledWith(CUID, MRUID, {
        action: "approve",
      });
    });

    it("calls reviewWorkOrder service with reject action and rejectionReason", async () => {
      mockReviewWorkOrder.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.reviewWorkOrder({
          action: "reject",
          rejectionReason: "Scope is too vague",
        });
      });

      expect(mockReviewWorkOrder).toHaveBeenCalledWith(CUID, MRUID, {
        action: "reject",
        rejectionReason: "Scope is too vague",
      });
    });

    it("updates query cache immediately from API response on success", async () => {
      const updatedRequest = {
        ...mockRequest,
        workOrder: { status: "rejected", rejectionReason: "Too expensive" },
      };
      mockReviewWorkOrder.mockResolvedValue({
        success: true,
        data: updatedRequest,
      });

      const { client, Wrapper } = makeWrapperWithClient();
      const setQueryDataSpy = jest.spyOn(client, "setQueryData");

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: Wrapper,
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.reviewWorkOrder({
          action: "reject",
          rejectionReason: "Too expensive",
        });
      });

      expect(setQueryDataSpy).toHaveBeenCalledWith(
        [`/maintenance_requests/${CUID}/${MRUID}`],
        updatedRequest
      );
    });
  });

  // ── markWorkDone ───────────────────────────────────────────────────────────

  describe("markWorkDone", () => {
    it("calls markWorkDone service with payload", async () => {
      mockMarkWorkDone.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.markWorkDone({
          completionNotes: "Fixed the faucet",
          actualCost: 32000,
        });
      });

      expect(mockMarkWorkDone).toHaveBeenCalledWith(CUID, MRUID, {
        completionNotes: "Fixed the faucet",
        actualCost: 32000,
      });
    });
  });

  // ── finalizeCompletion ────────────────────────────────────────────────────

  describe("finalizeCompletion", () => {
    it("calls finalizeCompletion service", async () => {
      mockFinalizeCompletion.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.finalizeCompletion();
      });

      expect(mockFinalizeCompletion).toHaveBeenCalledWith(CUID, MRUID);
    });
  });

  // ── submitInvoice ──────────────────────────────────────────────────────────

  describe("submitInvoice", () => {
    it("calls submitInvoice service with payload", async () => {
      mockSubmitInvoice.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.submitInvoice({
          amount: 250,
          description: "Replaced faucet cartridge",
          currency: "USD",
        });
      });

      expect(mockSubmitInvoice).toHaveBeenCalledWith(CUID, MRUID, {
        amount: 250,
        description: "Replaced faucet cartridge",
        currency: "USD",
      });
    });
  });

  // ── approveInvoice ─────────────────────────────────────────────────────────

  describe("approveInvoice", () => {
    it("calls reviewInvoice service with action:approve", async () => {
      mockReviewInvoice.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.approveInvoice({});
      });

      expect(mockReviewInvoice).toHaveBeenCalledWith(CUID, MRUID, {
        action: "approve",
      });
    });
  });

  // ── rejectInvoice ──────────────────────────────────────────────────────────

  describe("rejectInvoice", () => {
    it("calls reviewInvoice service with action:reject and rejectionReason", async () => {
      mockReviewInvoice.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.rejectInvoice({
          rejectionReason: "Missing itemised breakdown",
        });
      });

      expect(mockReviewInvoice).toHaveBeenCalledWith(CUID, MRUID, {
        action: "reject",
        rejectionReason: "Missing itemised breakdown",
      });
    });
  });

  // ── cancelRequest ──────────────────────────────────────────────────────────

  describe("cancelRequest", () => {
    it("calls cancelRequest service with reason", async () => {
      mockCancelRequest.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.cancelRequest({
          reason: "Resolved independently",
        });
      });

      expect(mockCancelRequest).toHaveBeenCalledWith(CUID, MRUID, {
        reason: "Resolved independently",
      });
    });

    it("calls cancelRequest service without reason when not provided", async () => {
      mockCancelRequest.mockResolvedValue({ success: true, data: {} });

      const { result } = renderHook(() => useMaintenanceRequest(CUID, MRUID), {
        wrapper: makeWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.cancelRequest({});
      });

      expect(mockCancelRequest).toHaveBeenCalledWith(CUID, MRUID, {
        reason: undefined,
      });
    });
  });
});
