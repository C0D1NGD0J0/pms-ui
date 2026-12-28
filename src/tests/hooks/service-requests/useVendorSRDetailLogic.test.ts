import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

// ── Mocks ──────────────────────────────────────────────────────────────────────

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

let mockAuthUser: Record<string, unknown> = { vendorInfo: { vuid: "vuid-1" } };
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ user: mockAuthUser }),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

jest.mock("@hooks/event/useEvent", () => ({
  useEvent: jest.fn(),
}));

let mockHasVendorManagement = true;
jest.mock("@hooks/contexts", () => ({
  useEntitlements: () => ({
    hasFeature: (feature: string) =>
      feature === "vendorManagement" ? mockHasVendorManagement : true,
    entitlementsLoading: false,
  }),
}));

let mockTeamMembers: Record<string, unknown>[] = [];
jest.mock("@users/vendors/hooks", () => ({
  useGetVendorTeamMembers: () => ({ teamMembers: mockTeamMembers }),
}));

jest.mock("@services/maintenance", () => ({
  maintenanceService: {
    getRequest: jest.fn(),
    respondToAssignment: jest.fn(),
    submitWorkOrder: jest.fn(),
    markWorkDone: jest.fn(),
    submitInvoice: jest.fn(),
  },
}));

import { maintenanceService } from "@services/maintenance";
import {
  useVendorServiceRequestDetailLogic,
  buildTimeline,
} from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/service-requests/hooks/useVendorServiceRequestDetailLogic";

const mockGetRequest = maintenanceService.getRequest as jest.Mock;
const mockRespondToAssignment =
  maintenanceService.respondToAssignment as jest.Mock;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const CUID = "cuid-1";
const UID = "uid-1";
const MRUID = "MR-VENDOR01";

const makeRequest = (
  status: string,
  workOrderStatus?: string
): Record<string, unknown> => ({
  mruid: MRUID,
  cuid: CUID,
  title: "Sparking electrical outlet",
  category: "electrical",
  priority: "urgent",
  status,
  workOrder: workOrderStatus ? { status: workOrderStatus } : undefined,
  media: [],
  createdAt: "2026-05-01T09:00:00Z",
});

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

beforeEach(() => {
  jest.clearAllMocks();
  mockAuthUser = { vendorInfo: { vuid: "vuid-1" } };
  mockTeamMembers = [];
  mockHasVendorManagement = true;
});

describe("useVendorServiceRequestDetailLogic — canAbandon gate", () => {
  it("is true when SR is in_progress and WO is rejected", async () => {
    mockGetRequest.mockResolvedValue({
      data: makeRequest("in_progress", "rejected"),
    });

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.canAbandon).toBe(true);
  });

  it("is false when SR is in_progress and WO is approved", async () => {
    mockGetRequest.mockResolvedValue({
      data: makeRequest("in_progress", "approved"),
    });

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.canAbandon).toBe(false);
  });

  it("is false when SR is assigned (not yet in_progress)", async () => {
    mockGetRequest.mockResolvedValue({
      data: makeRequest("assigned", "rejected"),
    });

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.canAbandon).toBe(false);
  });
});

describe("useVendorServiceRequestDetailLogic — handleAbandon mutation", () => {
  it("calls respondToAssignment with action:abandon", async () => {
    mockGetRequest.mockResolvedValue({
      data: makeRequest("in_progress", "rejected"),
    });
    mockRespondToAssignment.mockResolvedValue({ success: true, data: {} });

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      result.current.handleAbandon();
    });

    await waitFor(() =>
      expect(mockRespondToAssignment).toHaveBeenCalledWith(CUID, MRUID, {
        action: "abandon",
      })
    );
  });

  it("does not reset SR state when API call fails", async () => {
    mockGetRequest.mockResolvedValue({
      data: makeRequest("in_progress", "rejected"),
    });
    mockRespondToAssignment.mockRejectedValue(new Error("Server error"));

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      result.current.handleAbandon();
    });

    // canAbandon should still be true — request was not reset
    await waitFor(() => expect(result.current.isAbandoning).toBe(false));
    expect(result.current.canAbandon).toBe(true);
  });
});

// ── Cache invalidation on navigate-away mutations ─────────────────────────────

describe("useVendorServiceRequestDetailLogic — cache cleanup on navigation", () => {
  it("removes list query from cache after successful abandon", async () => {
    mockGetRequest.mockResolvedValue({
      data: makeRequest("in_progress", "rejected"),
    });
    mockRespondToAssignment.mockResolvedValue({ success: true, data: {} });

    const { client, Wrapper } = makeWrapperWithClient();
    const removeQueriesSpy = jest.spyOn(client, "removeQueries");

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: Wrapper }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      result.current.handleAbandon();
    });

    await waitFor(() =>
      expect(removeQueriesSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          queryKey: [`/maintenance_requests/${CUID}`],
        })
      )
    );
  });

  it("removes list query from cache after successful decline", async () => {
    mockGetRequest.mockResolvedValue({
      data: makeRequest("assigned"),
    });
    mockRespondToAssignment.mockResolvedValue({ success: true, data: {} });

    const { client, Wrapper } = makeWrapperWithClient();
    const removeQueriesSpy = jest.spyOn(client, "removeQueries");

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: Wrapper }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      result.current.handleDeclineConfirm({ reason: "Not available" });
    });

    await waitFor(() =>
      expect(removeQueriesSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          queryKey: [`/maintenance_requests/${CUID}`],
        })
      )
    );
  });

  it("does not remove list query when abandon fails", async () => {
    mockGetRequest.mockResolvedValue({
      data: makeRequest("in_progress", "rejected"),
    });
    mockRespondToAssignment.mockRejectedValue(new Error("Server error"));

    const { client, Wrapper } = makeWrapperWithClient();
    const removeQueriesSpy = jest.spyOn(client, "removeQueries");

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: Wrapper }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      result.current.handleAbandon();
    });

    await waitFor(() => expect(result.current.isAbandoning).toBe(false));
    expect(removeQueriesSpy).not.toHaveBeenCalled();
  });
});

// ── buildTimeline — vendor role filtering ─────────────────────────────────────

describe("buildTimeline (vendor hook) — timeline role filtering", () => {
  const baseRequest = {
    mruid: MRUID,
    status: "open",
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-02T00:00:00Z",
  };

  it("excludes 'Request Received' and 'Request Opened' from vendor timeline", () => {
    const titles = buildTimeline({
      ...baseRequest,
      status: "open",
    } as any).map((i) => i.title);
    expect(titles).not.toContain("Request Received");
    expect(titles).not.toContain("Request Opened");
  });

  it("does not expose WO estimated cost in timeline desc", () => {
    const withWO = {
      ...baseRequest,
      status: "assigned",
      assignedAt: "2024-01-03T00:00:00Z",
      vendorId: "v-1",
      workOrder: {
        status: "pending_review",
        submittedAt: "2024-01-04T00:00:00Z",
        estimatedCostInCents: 9999,
      },
    };
    const items = buildTimeline(withWO as any);
    const wo = items.find((i) => i.title === "Work Order Submitted");
    expect(wo).toBeDefined();
    expect(wo?.desc).toBeUndefined();
  });
});

describe("useVendorServiceRequestDetailLogic — technician identity (uid)", () => {
  const TECH_UID = "TECHUID00001";

  it("sends the selected team member's uid when accepting", async () => {
    mockTeamMembers = [
      {
        uid: TECH_UID,
        firstName: "Mike",
        lastName: "Rivera",
        isActive: true,
        email: "mike@example.com",
      },
    ];
    mockGetRequest.mockResolvedValue({ data: makeRequest("assigned") });
    mockRespondToAssignment.mockResolvedValue({ success: true, data: {} });

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: makeWrapper() }
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => result.current.setSelectedTechUid(TECH_UID));
    await act(async () => {
      result.current.handleAcceptConfirm();
    });

    await waitFor(() =>
      expect(mockRespondToAssignment).toHaveBeenCalledWith(CUID, MRUID, {
        action: "accept",
        technician: {
          name: "Mike Rivera",
          email: "mike@example.com",
          uid: TECH_UID,
        },
      })
    );
    const payload = mockRespondToAssignment.mock.calls[0][2];
    expect(payload.technician).not.toHaveProperty("userId");
  });

  it("lets a team member manage the WO when assignedTechnician.uid is theirs", async () => {
    mockAuthUser = {
      uid: TECH_UID,
      vendorInfo: { vuid: "vuid-1", isPrimaryVendor: false },
    };
    mockGetRequest.mockResolvedValue({
      data: {
        ...makeRequest("in_progress"),
        assignedTechnician: { uid: TECH_UID, name: "Mike Rivera" },
      },
    });

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: makeWrapper() }
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.canManageWO).toBe(true);
  });

  it("blocks a team member when the job is assigned to another technician", async () => {
    mockAuthUser = {
      uid: TECH_UID,
      vendorInfo: { vuid: "vuid-1", isPrimaryVendor: false },
    };
    mockGetRequest.mockResolvedValue({
      data: {
        ...makeRequest("in_progress"),
        assignedTechnician: { uid: "OTHERTECH001", name: "Someone Else" },
      },
    });

    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: makeWrapper() }
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.canManageWO).toBe(false);
  });
});

describe("useVendorServiceRequestDetailLogic — plan without vendor management", () => {
  const renderDetail = async (status: string, workOrderStatus?: string) => {
    mockGetRequest.mockResolvedValue({
      data: makeRequest(status, workOrderStatus),
    });
    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper: makeWrapper() }
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    return result;
  };

  it("offers accept, decline and work orders while the plan includes it", async () => {
    const result = await renderDetail("assigned");

    expect(result.current.isPlanReadOnly).toBe(false);
    expect(result.current.canAccept).toBe(true);
    expect(result.current.canDecline).toBe(true);
    expect(result.current.canManageWO).toBe(true);
  });

  it("hides new work but keeps invoicing finished work when the plan lacks it", async () => {
    mockHasVendorManagement = false;
    const assigned = await renderDetail("assigned");

    expect(assigned.current.isPlanReadOnly).toBe(true);
    expect(assigned.current.canAccept).toBe(false);
    expect(assigned.current.canDecline).toBe(false);
    expect(assigned.current.canManageWO).toBe(false);

    const awaitingInvoice = await renderDetail("awaiting_invoice", "approved");
    expect(awaitingInvoice.current.canSubmitInvoice).toBe(true);
  });
});
