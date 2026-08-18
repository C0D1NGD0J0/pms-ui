import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { ConditionRating } from "@interfaces/inspection.interface";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useInspectionFormLogic } from "@app/(protectedRoutes)/inspections/[cuid]/[iuid]/edit/hooks/forms/useInspectionFormLogic";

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
    user: { uid: "user-1" },
  }),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    message: { success: jest.fn(), error: jest.fn() },
    openNotification: jest.fn(),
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
          type: "move_out",
          status: "in_progress",
          scheduledDate: "2026-07-20T10:00:00Z",
          overallCondition: "",
          overallNotes: { text: "" },
          rooms: [
            {
              name: "Living Room",
              condition: ConditionRating.EXCELLENT,
              notes: { text: "All good" },
              items: [
                { name: "Walls", condition: ConditionRating.EXCELLENT },
                { name: "Flooring", condition: ConditionRating.GOOD },
              ],
              media: [
                {
                  url: "photo0.jpg",
                  status: "active",
                  uploadedAt: "2026-07-10",
                  uploadedBy: "u1",
                },
              ],
            },
            {
              name: "Kitchen",
              condition: ConditionRating.GOOD,
              notes: { text: "Minor wear" },
              items: [
                { name: "Countertops", condition: ConditionRating.FAIR },
                { name: "Cabinets", condition: ConditionRating.GOOD },
              ],
              media: [
                {
                  url: "photo1.jpg",
                  status: "uploaded",
                  uploadedAt: "2026-07-10",
                  uploadedBy: "u1",
                },
                {
                  url: "photo2.jpg",
                  status: "uploaded",
                  uploadedAt: "2026-07-10",
                  uploadedBy: "u1",
                },
              ],
            },
            {
              name: "Bedroom",
              condition: ConditionRating.GOOD,
              notes: { text: "Closet off track" },
              items: [
                { name: "Walls", condition: ConditionRating.GOOD },
                { name: "Closet", condition: ConditionRating.FAIR },
              ],
              media: [
                {
                  url: "photo3.jpg",
                  status: "uploaded",
                  uploadedAt: "2026-07-10",
                  uploadedBy: "u1",
                },
                {
                  url: "photo4.jpg",
                  status: "uploaded",
                  uploadedAt: "2026-07-10",
                  uploadedBy: "u1",
                },
              ],
            },
            {
              name: "Bathroom",
              condition: ConditionRating.FAIR,
              notes: { text: "Grout needs work" },
              items: [
                { name: "Tub/Shower", condition: ConditionRating.FAIR },
                { name: "Tile", condition: ConditionRating.FAIR },
              ],
              media: [
                {
                  url: "photo5.jpg",
                  status: "uploaded",
                  uploadedAt: "2026-07-10",
                  uploadedBy: "u1",
                },
                {
                  url: "photo6.jpg",
                  status: "uploaded",
                  uploadedAt: "2026-07-10",
                  uploadedBy: "u1",
                },
              ],
            },
          ],
          media: [],
          createdBy: "staff-1",
          createdAt: "2026-07-10T08:00:00Z",
          updatedAt: "2026-07-10T08:00:00Z",
        },
      },
    }),
    updateInspection: jest.fn(),
    submitInspection: jest.fn(),
  },
}));

jest.mock(
  "@app/(protectedRoutes)/inspections/[cuid]/[iuid]/edit/hooks/mutations",
  () => ({
    useSaveInspectionDraft: () => ({ mutate: jest.fn(), isPending: false }),
    useSubmitInspection: () => ({ mutate: jest.fn(), isPending: false }),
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

describe("useInspectionFormLogic", () => {
  it("initial activeRoomIndex is 0", async () => {
    const { result } = renderHook(
      () => useInspectionFormLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.rooms.length).toBeGreaterThan(0);
    });

    expect(result.current.activeRoomIndex).toBe(0);
  });

  it("handleNext increments activeRoomIndex", async () => {
    const { result } = renderHook(
      () => useInspectionFormLogic({ iuid: "ins-001" }),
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
      () => useInspectionFormLogic({ iuid: "ins-001" }),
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
      () => useInspectionFormLogic({ iuid: "ins-001" }),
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
      () => useInspectionFormLogic({ iuid: "ins-001" }),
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

  it("handleItemConditionChange updates item condition", async () => {
    const { result } = renderHook(
      () => useInspectionFormLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.rooms.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.handleItemConditionChange(0, ConditionRating.FAIR);
    });

    expect(result.current.rooms[0].items[0].condition).toBe(
      ConditionRating.FAIR
    );
  });

  it("handleNotesChange updates room notes", async () => {
    const { result } = renderHook(
      () => useInspectionFormLogic({ iuid: "ins-001" }),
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

  it("canSubmit is false when rooms with Fair/Poor ratings have no notes", async () => {
    const { result } = renderHook(
      () => useInspectionFormLogic({ iuid: "ins-001" }),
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

  it("canSubmit is true when all rooms are done and Fair/Poor rooms have notes", async () => {
    const { result } = renderHook(
      () => useInspectionFormLogic({ iuid: "ins-001" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.rooms.length).toBeGreaterThan(0);
    });

    // All 4 mock rooms already have non-NA conditions with notes
    expect(result.current.canSubmit).toBe(true);
  });
});
