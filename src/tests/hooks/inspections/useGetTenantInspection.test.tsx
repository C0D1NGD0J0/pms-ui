import React from "react";
import { inspectionService } from "@services/inspection";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
} from "@interfaces/inspection.interface";
import { useGetTenantInspection } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/hooks/queries/useGetTenantInspection";

jest.mock("@services/inspection", () => ({
  inspectionService: {
    getInspection: jest.fn(),
  },
}));

const mockInspection = {
  _id: "1",
  iuid: "ins-001",
  cuid: "client-1",
  type: InspectionType.MOVE_IN,
  status: InspectionStatus.SCHEDULED,
  scheduledDate: "2026-07-20T10:00:00Z",
  rooms: [
    {
      name: "Living Room",
      condition: ConditionRating.NA,
      items: [{ name: "Walls", condition: ConditionRating.NA }],
      media: [],
    },
  ],
  media: [],
  createdBy: "staff-1",
  createdAt: "2026-07-10T08:00:00Z",
  updatedAt: "2026-07-10T08:00:00Z",
  propertyId: { _id: "prop-1", pid: "prop-1", name: "Oakwood Apartments" },
  tenantId: {
    _id: "t-1",
    uid: "tenant-uid-1",
    email: "john@example.com",
    profile: {
      personalInfo: { firstName: "John", lastName: "Smith" },
    },
  },
  inspectorUid: "staff-uid-1",
  inspectorInfo: {
    firstName: "James",
    lastName: "Carter",
    email: "james@example.com",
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
  (inspectionService.getInspection as jest.Mock).mockResolvedValue({
    data: { success: true, data: mockInspection },
  });
});

describe("useGetTenantInspection", () => {
  it("returns a single inspection", async () => {
    const { result } = renderHook(
      () => useGetTenantInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toBeDefined();
    expect(result.current.data?.iuid).toBe("ins-001");
    expect(result.current.data?.cuid).toBe("client-1");
  });

  it("inspection has rooms array with correct structure", async () => {
    const { result } = renderHook(
      () => useGetTenantInspection("client-1", "ins-001"),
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
      () => useGetTenantInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    expect(result.current.isLoading).toBe(true);
  });

  it("does not fetch when cuid is empty", () => {
    const { result } = renderHook(() => useGetTenantInspection("", "ins-001"), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it("does not fetch when iuid is empty", () => {
    const { result } = renderHook(
      () => useGetTenantInspection("client-1", ""),
      { wrapper: createWrapper() }
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it("inspection has populated property and tenant info", async () => {
    const { result } = renderHook(
      () => useGetTenantInspection("client-1", "ins-001"),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    const inspection = result.current.data!;
    expect(inspection.propertyId).toHaveProperty("name");
    expect(inspection.tenantId).toHaveProperty("email");
    expect(inspection.inspectorInfo).toHaveProperty("email");
  });
});
