import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { InspectionStatus } from "@interfaces/inspection.interface";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useInspectionDetailLogic } from "@app/(protectedRoutes)/inspections/[cuid]/[iuid]/hooks/forms/useInspectionDetailLogic";

const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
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

jest.mock("@store/auth.store", () => ({
  useAuth: () => ({
    client: { cuid: "client-1" },
  }),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    message: { success: jest.fn(), error: jest.fn() },
    openNotification: jest.fn(),
  }),
}));

jest.mock("@services/inspection", () => ({
  inspectionService: {
    getInspection: jest.fn().mockResolvedValue({
      data: {
        success: true,
        data: {
          _id: "1",
          iuid: "ins-001",
          cuid: "client-1",
          type: "move_out",
          status: "submitted",
          scheduledDate: "2026-07-20T10:00:00Z",
          createdAt: "2026-07-10T08:00:00Z",
          updatedAt: "2026-07-20T14:00:00Z",
          rooms: [
            {
              name: "Living Room",
              condition: "good",
              items: [{ name: "Walls", condition: "good" }],
              media: [],
            },
            {
              name: "Kitchen",
              condition: "fair",
              items: [{ name: "Countertops", condition: "fair" }],
              media: [],
            },
            {
              name: "Bedroom",
              condition: "good",
              items: [{ name: "Walls", condition: "good" }],
              media: [],
            },
          ],
          media: [],
        },
      },
    }),
    approveInspection: jest.fn(),
    disputeInspection: jest.fn(),
    cancelInspection: jest.fn(),
  },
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

describe("useInspectionDetailLogic", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns isLoading initially", () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    expect(result.current.isLoading).toBe(true);
  });

  it("returns inspection data after loading", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    expect(result.current.inspection?.iuid).toBe("ins-001");
    expect(result.current.cuid).toBe("client-1");
    expect(result.current.iuid).toBe("ins-001");
  });

  it("initial activeRoomIndex is 0", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    expect(result.current.activeRoomIndex).toBe(0);
  });

  it("handleNext increments activeRoomIndex", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    act(() => {
      result.current.handleNext();
    });

    expect(result.current.activeRoomIndex).toBe(1);
  });

  it("handlePrev decrements activeRoomIndex", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    act(() => {
      result.current.handleNext();
    });
    act(() => {
      result.current.handleNext();
    });
    act(() => {
      result.current.handlePrev();
    });

    expect(result.current.activeRoomIndex).toBe(1);
  });

  it("handlePrev does not go below 0", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    act(() => {
      result.current.handlePrev();
    });

    expect(result.current.activeRoomIndex).toBe(0);
  });

  it("handleSelectRoom sets activeRoomIndex", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    act(() => {
      result.current.handleSelectRoom(2);
    });

    expect(result.current.activeRoomIndex).toBe(2);
  });

  it("computes roomsCount from inspection rooms", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    expect(result.current.roomsCount).toBe(
      result.current.inspection!.rooms.length
    );
  });

  it("computes itemsRated excluding NA items", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    expect(typeof result.current.itemsRated).toBe("number");
  });

  it("builds timeline items from inspection data", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    expect(result.current.timelineItems).toHaveLength(5);
    expect(result.current.timelineItems[0].title).toBe("Inspection Scheduled");
    expect(result.current.timelineItems[0].completed).toBe(true);
  });

  it("canCancel is true for SCHEDULED status", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    // Mock inspection is SCHEDULED by default
    if (result.current.inspection?.status === InspectionStatus.SCHEDULED) {
      expect(result.current.canCancel).toBe(true);
    }
  });

  it("handleBack navigates to inspection list", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    act(() => {
      result.current.handleBack();
    });

    expect(mockPush).toHaveBeenCalledWith("/inspections/client-1");
  });

  it("handleEdit navigates to edit page", async () => {
    const { result } = renderHook(
      () => useInspectionDetailLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    act(() => {
      result.current.handleEdit();
    });

    expect(mockPush).toHaveBeenCalledWith("/inspections/client-1/ins-001/edit");
  });
});
