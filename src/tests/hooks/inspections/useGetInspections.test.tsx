import React from "react";
import { inspectionService } from "@services/inspection";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  InspectionStatus,
  InspectionType,
} from "@interfaces/inspection.interface";
import { useGetInspections } from "@app/(protectedRoutes)/inspections/[cuid]/hooks/queries/useGetInspections";

jest.mock("@services/inspection", () => ({
  inspectionService: {
    listInspections: jest.fn(),
  },
}));

const mockListResponse = {
  data: {
    success: true,
    data: {
      items: [
        {
          _id: "1",
          iuid: "ins-001",
          cuid: "client-1",
          type: InspectionType.MOVE_IN,
          status: InspectionStatus.SCHEDULED,
          scheduledDate: "2026-07-20T10:00:00Z",
          rooms: [],
          media: [],
        },
        {
          _id: "2",
          iuid: "ins-002",
          cuid: "client-1",
          type: InspectionType.MOVE_OUT,
          status: InspectionStatus.SUBMITTED,
          scheduledDate: "2026-07-15T14:00:00Z",
          rooms: [],
          media: [],
        },
      ],
      pagination: {
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
        currentPage: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    },
  },
};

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

beforeEach(() => {
  (inspectionService.listInspections as jest.Mock).mockResolvedValue(
    mockListResponse
  );
});

describe("useGetInspections", () => {
  it("returns inspection data", async () => {
    const { result } = renderHook(() => useGetInspections("client-1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.inspections.length).toBeGreaterThan(0);
    });
  });

  it("returns pagination info", async () => {
    const { result } = renderHook(() => useGetInspections("client-1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.totalCount).toBeGreaterThan(0);
    });
  });

  it("inspection data has correct shape", async () => {
    const { result } = renderHook(() => useGetInspections("client-1"), {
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
