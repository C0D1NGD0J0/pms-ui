import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { ConditionRating } from "@interfaces/inspection.interface";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useTenantInspectionDetailLogic } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/hooks/useTenantInspectionDetailLogic";

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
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
    user: { uid: "tenant-1" },
  }),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    message: { success: jest.fn(), error: jest.fn() },
    openNotification: jest.fn(),
  }),
}));

jest.mock("@hooks/useMediaCapture", () => ({
  useMediaCapture: () => ({
    handleFileChange: jest.fn(),
    acceptAttr: "image/*",
    files: [],
    removeFile: jest.fn(),
    clearFiles: jest.fn(),
  }),
}));

jest.mock("@components/Accordion/components/useIsMobile", () => ({
  useIsMobile: () => false,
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
          type: "move_in",
          status: "scheduled",
          scheduledDate: "2026-07-20T10:00:00Z",
          overallCondition: undefined,
          overallNotes: { text: "" },
          rooms: [
            {
              name: "Living Room",
              condition: "excellent",
              notes: { text: "All good" },
              items: [
                { name: "Walls", condition: "excellent" },
                { name: "Flooring", condition: "good" },
              ],
              media: [],
            },
            {
              name: "Kitchen",
              condition: "good",
              notes: { text: "Minor wear" },
              items: [
                { name: "Countertops", condition: "fair" },
                { name: "Cabinets", condition: "good" },
              ],
              media: [],
            },
            {
              name: "Bedroom",
              condition: "good",
              notes: { text: "Closet off track" },
              items: [
                { name: "Walls", condition: "good" },
                { name: "Closet", condition: "fair" },
              ],
              media: [],
            },
            {
              name: "Bathroom",
              condition: "fair",
              notes: { text: "Grout needs work" },
              items: [
                { name: "Tub/Shower", condition: "fair" },
                { name: "Tile", condition: "fair" },
              ],
              media: [],
            },
          ],
          media: [],
          createdBy: "staff-1",
          createdAt: "2026-07-10T08:00:00Z",
          updatedAt: "2026-07-10T08:00:00Z",
          leaseId: {
            _id: "lease-1",
            propertyUnitId: { _id: "u1", unitNumber: "2B" },
          },
          propertyId: {
            _id: "prop-1",
            pid: "prop-1",
            title: "Oakwood Apartments",
          },
          inspectorId: {
            _id: "staff-1",
            firstName: "James",
            lastName: "Carter",
            email: "james@example.com",
          },
          tenantId: {
            _id: "tenant-1",
            firstName: "John",
            lastName: "Smith",
            email: "john@example.com",
          },
        },
      },
    }),
    updateInspection: jest.fn(),
    submitInspection: jest.fn(),
    acknowledgeInspection: jest.fn(),
    disputeInspection: jest.fn(),
  },
}));

jest.mock(
  "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/hooks/mutations",
  () => ({
    useTenantSaveDraft: () => ({ mutate: jest.fn(), isPending: false }),
    useTenantSubmitInspection: () => ({ mutate: jest.fn(), isPending: false }),
    useTenantAcknowledgeInspection: () => ({
      mutate: jest.fn(),
      isPending: false,
    }),
    useTenantDisputeInspection: () => ({
      mutate: jest.fn(),
      isPending: false,
    }),
    useTenantAddNote: () => ({ mutate: jest.fn(), isPending: false }),
  })
);

jest.mock(
  "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/hooks/forms",
  () => ({
    useTenantDisputeForm: () => ({
      form: {
        values: { responseType: "acknowledge", disputeNotes: "" },
        errors: {},
        setFieldValue: jest.fn(),
        validate: jest.fn().mockReturnValue({ hasErrors: false }),
        onSubmit: (handler: (v: Record<string, string>) => void) => () =>
          handler({ responseType: "acknowledge", disputeNotes: "" }),
        reset: jest.fn(),
      },
      canSubmitResponse: true,
      resetForm: jest.fn(),
    }),
  })
);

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

const hookParams = {
  cuid: "client-1",
  uid: "tenant-1",
  iuid: "ins-001",
};

describe("useTenantInspectionDetailLogic", () => {
  it("initial activeRoomIndex is 0", async () => {
    const { result } = renderHook(
      () => useTenantInspectionDetailLogic(hookParams),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.rooms.length).toBeGreaterThan(0);
    });

    expect(result.current.activeRoomIndex).toBe(0);
  });

  it("handleNext increments activeRoomIndex", async () => {
    const { result } = renderHook(
      () => useTenantInspectionDetailLogic(hookParams),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.rooms.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.handleNext();
    });

    expect(result.current.activeRoomIndex).toBe(1);
  });

  it("handlePrev decrements activeRoomIndex", async () => {
    const { result } = renderHook(
      () => useTenantInspectionDetailLogic(hookParams),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.rooms.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.handleNext();
    });
    act(() => {
      result.current.handleNext();
    });

    expect(result.current.activeRoomIndex).toBe(2);

    act(() => {
      result.current.handlePrev();
    });

    expect(result.current.activeRoomIndex).toBe(1);
  });

  it("handleSelectRoom sets activeRoomIndex", async () => {
    const { result } = renderHook(
      () => useTenantInspectionDetailLogic(hookParams),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.rooms.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.handleSelectRoom(3);
    });

    expect(result.current.activeRoomIndex).toBe(3);
  });

  it("handleRoomConditionChange updates room condition", async () => {
    const { result } = renderHook(
      () => useTenantInspectionDetailLogic(hookParams),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.rooms.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.handleRoomConditionChange(ConditionRating.POOR);
    });

    expect(result.current.rooms[0].condition).toBe(ConditionRating.POOR);
  });

  it("handleNotesChange updates room notes", async () => {
    const { result } = renderHook(
      () => useTenantInspectionDetailLogic(hookParams),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.rooms.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.handleNotesChange("New notes for this room");
    });

    expect(result.current.rooms[0].notes).toEqual({
      text: "New notes for this room",
      html: "New notes for this room",
    });
  });

  it("mode is move_in_fill for the default mock (move_in + scheduled)", async () => {
    const { result } = renderHook(
      () => useTenantInspectionDetailLogic(hookParams),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.inspection).toBeDefined();
    });

    expect(result.current.mode).toBe("move_in_fill");
  });

  it("canSubmit is false when rooms with Fair/Poor ratings have no notes", async () => {
    const { result } = renderHook(
      () => useTenantInspectionDetailLogic(hookParams),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.rooms.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.handleRoomConditionChange(ConditionRating.FAIR);
      result.current.handleNotesChange("");
    });

    expect(result.current.canSubmit).toBe(false);
  });
});
