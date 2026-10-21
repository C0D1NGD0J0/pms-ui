import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useVendorJobsLogic } from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/jobs/hooks/useVendorJobsLogic";

const mockUseAuth = jest.fn();
jest.mock("@store/auth.store", () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock("@hooks/useTour", () => ({ useTour: jest.fn() }));

const mockListRequests = jest.fn();
jest.mock("@services/maintenance", () => ({
  maintenanceService: {
    listRequests: (...args: unknown[]) => mockListRequests(...args),
  },
}));

const CUID = "client-abc";
const UID = "TECHUID00001";
const TECH_SUB = "507f1f77bcf86cd799439011";

const makeItem = (mruid: string, technicianUid?: string) => ({
  mruid,
  cuid: CUID,
  title: `Job ${mruid}`,
  status: "in_progress",
  priority: "normal",
  category: "plumbing",
  createdAt: "2026-05-01T09:00:00Z",
  assignedTechnician: technicianUid
    ? { uid: technicianUid, name: "Tech" }
    : undefined,
});

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
  Wrapper.displayName = "QueryWrapper";
  return Wrapper;
}

describe("useVendorJobsLogic — team member scoping", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: {
        uid: UID,
        sub: TECH_SUB,
        vendorInfo: { isPrimaryVendor: false },
      },
    });
  });

  it("filters the list by assignedTechnicianUid, never the _id", async () => {
    mockListRequests.mockResolvedValue({ success: true, data: { items: [] } });

    renderHook(() => useVendorJobsLogic(CUID, UID), {
      wrapper: makeWrapper(),
    });

    await waitFor(() =>
      expect(mockListRequests).toHaveBeenCalledWith(CUID, {
        assignedTechnicianUid: UID,
        limit: 100,
      })
    );
    expect(JSON.stringify(mockListRequests.mock.calls)).not.toContain(TECH_SUB);
  });

  it("keeps only rows whose assignedTechnician.uid matches the user", async () => {
    mockListRequests.mockResolvedValue({
      success: true,
      data: {
        items: [
          makeItem("MR-MINE", UID),
          makeItem("MR-OTHER", "OTHERTECH001"),
          makeItem("MR-LEGACY"),
        ],
      },
    });

    const { result } = renderHook(() => useVendorJobsLogic(CUID, UID), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.rows.map((row) => row.mruid)).toEqual(["MR-MINE"]);
  });

  it("primary vendor lists by vendorUid without a technician filter", async () => {
    mockUseAuth.mockReturnValue({
      user: { uid: UID, vendorInfo: { isPrimaryVendor: true } },
    });
    mockListRequests.mockResolvedValue({ success: true, data: { items: [] } });

    renderHook(() => useVendorJobsLogic(CUID, UID), {
      wrapper: makeWrapper(),
    });

    await waitFor(() =>
      expect(mockListRequests).toHaveBeenCalledWith(CUID, {
        vendorUid: UID,
        limit: 100,
      })
    );
  });
});
