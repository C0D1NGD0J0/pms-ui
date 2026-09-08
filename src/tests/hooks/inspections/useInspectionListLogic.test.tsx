import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useInspectionListLogic } from "@app/(protectedRoutes)/inspections/[cuid]/hooks/forms/useInspectionListLogic";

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

jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({
    isSubscriptionActive: true,
  }),
}));

jest.mock("@services/inspection", () => ({
  inspectionService: {
    listInspections: jest.fn().mockResolvedValue({
      data: {
        success: true,
        data: {
          items: [
            {
              _id: "1",
              iuid: "ins-001",
              type: "move_in",
              status: "scheduled",
              scheduledDate: "2026-07-20T10:00:00Z",
              rooms: [],
              media: [],
            },
          ],
          pagination: { total: 1, page: 1, limit: 10 },
        },
      },
    }),
    createInspection: jest.fn(),
  },
}));

jest.mock("@services/lease", () => ({
  leaseService: {
    getFilteredLeases: jest.fn().mockResolvedValue({
      items: [
        {
          _id: "lease-1",
          luid: "lease-1",
          tenantName: "John Smith",
          propertyAddress: "123 Oak St",
          unitNumber: "2B",
          endDate: "2027-03-31",
          startDate: "2026-04-01",
          gracePeriodDays: 7,
          fees: { securityDeposit: 2400 },
          property: {
            pid: "prop-1",
            name: "Oak Property",
            managedByUid: "staff-1",
          },
        },
      ],
    }),
  },
}));

jest.mock("@services/users", () => ({
  userService: {
    getFilteredUsers: jest.fn().mockResolvedValue({
      items: [
        {
          _id: "staff-1",
          uid: "staff-1",
          firstName: "James",
          lastName: "Carter",
        },
      ],
    }),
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

describe("useInspectionListLogic", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns cuid from auth store", async () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    expect(result.current.cuid).toBe("client-1");
  });

  it("initializes with empty search and default filters", () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    expect(result.current.searchQuery).toBe("");
    expect(result.current.typeFilter).toBe("all");
    expect(result.current.sortDirection).toBe("");
    expect(result.current.isModalOpen).toBe(false);
  });

  it("provides type filter options", () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    expect(result.current.typeFilterOptions).toHaveLength(4);
    expect(result.current.typeFilterOptions[0].label).toBe("All Types");
  });

  it("handleSearch updates searchQuery", () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.handleSearch({
        target: { value: "oakwood" },
      } as React.ChangeEvent<HTMLInputElement>);
    });

    expect(result.current.searchQuery).toBe("oakwood");
  });

  it("handleTypeFilter updates typeFilter", () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.handleTypeFilter("move_in");
    });

    expect(result.current.typeFilter).toBe("move_in");
  });

  it("handleSortDirectionChange cycles through directions", () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    expect(result.current.sortDirection).toBe("");

    act(() => {
      result.current.handleSortDirectionChange();
    });
    expect(result.current.sortDirection).toBe("asc");

    act(() => {
      result.current.handleSortDirectionChange();
    });
    expect(result.current.sortDirection).toBe("desc");

    act(() => {
      result.current.handleSortDirectionChange();
    });
    expect(result.current.sortDirection).toBe("");
  });

  it("handleOpenModal and handleCloseModal toggle modal state", () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isModalOpen).toBe(false);

    act(() => {
      result.current.handleOpenModal();
    });
    expect(result.current.isModalOpen).toBe(true);

    act(() => {
      result.current.handleCloseModal();
    });
    expect(result.current.isModalOpen).toBe(false);
  });

  it("handleRowClick navigates to inspection detail", () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.handleRowClick({ iuid: "ins-005" } as any);
    });

    expect(mockPush).toHaveBeenCalledWith("/inspections/client-1/ins-005");
  });

  it("provides schedule form field setters", () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    expect(typeof result.current.setScheduleType).toBe("function");
    expect(typeof result.current.setScheduleLease).toBe("function");
    expect(typeof result.current.setScheduleDate).toBe("function");
    expect(typeof result.current.setScheduleInspector).toBe("function");
    expect(typeof result.current.setScheduleNotes).toBe("function");
    expect(typeof result.current.setRefundDeposit).toBe("function");
  });

  it("provides lease and inspector options when modal is open", async () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    // Open the schedule modal to trigger data fetching
    act(() => {
      result.current.handleOpenModal();
    });

    await waitFor(() => {
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
    });

    await waitFor(() => {
      expect(result.current.inspectorOptions.length).toBeGreaterThan(0);
    });

    expect(result.current.leaseOptions[0]).toHaveProperty("value");
    expect(result.current.leaseOptions[0]).toHaveProperty("label");
  });

  it("returns inspections data after loading", async () => {
    const { result } = renderHook(() => useInspectionListLogic(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.inspections.length).toBeGreaterThan(0);
    });

    expect(result.current.totalCount).toBeGreaterThan(0);
  });
});
