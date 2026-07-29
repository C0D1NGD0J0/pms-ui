import React from "react";
import { inspectionService } from "@services/inspection";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
} from "@interfaces/inspection.interface";
import { useGetInspection } from "@app/(protectedRoutes)/inspections/[cuid]/[iuid]/hooks/queries/useGetInspection";

jest.mock("@services/inspection", () => ({
  inspectionService: {
    getInspection: jest.fn(),
  },
}));

const mockInspection = {
  _id: "1",
  iuid: "ins-001",
  cuid: "client-1",
  type: InspectionType.MOVE_OUT,
  status: InspectionStatus.SUBMITTED,
  scheduledDate: "2026-07-20T10:00:00Z",
  rooms: [
    {
      name: "Living Room",
      condition: ConditionRating.GOOD,
      items: [{ name: "Walls", condition: ConditionRating.GOOD }],
      media: [],
    },
  ],
  media: [],
  createdBy: "staff-1",
  createdAt: "2026-07-10T08:00:00Z",
  updatedAt: "2026-07-10T08:00:00Z",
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
  (inspectionService.getInspection as jest.Mock).mockResolvedValue({
    data: { success: true, data: mockInspection },
  });
});

describe("useGetInspection", () => {
  it("returns a single inspection", async () => {
    const { result } = renderHook(
      () => useGetInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toBeDefined();
    expect(result.current.data?.iuid).toBe("ins-001");
    expect(result.current.data?.cuid).toBe("client-1");
  });

  it("inspection has rooms array", async () => {
    const { result } = renderHook(
      () => useGetInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(Array.isArray(result.current.data?.rooms)).toBe(true);
    expect(result.current.data!.rooms.length).toBeGreaterThan(0);

    const firstRoom = result.current.data!.rooms[0];
    expect(firstRoom).toHaveProperty("name");
    expect(firstRoom).toHaveProperty("condition");
    expect(firstRoom).toHaveProperty("items");
  });

  it("returns isLoading initially", () => {
    const { result } = renderHook(
      () => useGetInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    expect(result.current.isLoading).toBe(true);
  });
});
