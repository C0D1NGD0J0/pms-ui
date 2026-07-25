import { renderHook, act } from "@testing-library/react";
import { ConditionRating } from "@interfaces/inspection.interface";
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

describe("useInspectionFormLogic", () => {
  it("initial activeRoomIndex is 0", () => {
    const { result } = renderHook(() =>
      useInspectionFormLogic({ iuid: "ins-001" })
    );

    expect(result.current.activeRoomIndex).toBe(0);
  });

  it("handleNext increments activeRoomIndex", () => {
    const { result } = renderHook(() =>
      useInspectionFormLogic({ iuid: "ins-001" })
    );

    act(() => {
      result.current.handleNext();
    });

    expect(result.current.activeRoomIndex).toBe(1);
  });

  it("handlePrev decrements activeRoomIndex", () => {
    const { result } = renderHook(() =>
      useInspectionFormLogic({ iuid: "ins-001" })
    );

    // Move forward first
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

  it("handleSelectRoom sets activeRoomIndex", () => {
    const { result } = renderHook(() =>
      useInspectionFormLogic({ iuid: "ins-001" })
    );

    act(() => {
      result.current.handleSelectRoom(3);
    });

    expect(result.current.activeRoomIndex).toBe(3);
  });

  it("handleRoomConditionChange updates room condition", () => {
    const { result } = renderHook(() =>
      useInspectionFormLogic({ iuid: "ins-001" })
    );

    act(() => {
      result.current.handleRoomConditionChange(ConditionRating.POOR);
    });

    expect(result.current.rooms[0].condition).toBe(ConditionRating.POOR);
  });

  it("handleItemConditionChange updates item condition", () => {
    const { result } = renderHook(() =>
      useInspectionFormLogic({ iuid: "ins-001" })
    );

    act(() => {
      result.current.handleItemConditionChange(0, ConditionRating.FAIR);
    });

    expect(result.current.rooms[0].items[0].condition).toBe(
      ConditionRating.FAIR
    );
  });

  it("handleNotesChange updates room notes", () => {
    const { result } = renderHook(() =>
      useInspectionFormLogic({ iuid: "ins-001" })
    );

    act(() => {
      result.current.handleNotesChange("New notes for this room");
    });

    expect(result.current.rooms[0].notes).toBe("New notes for this room");
  });

  it("canSubmit is false when rooms with Fair/Poor ratings have no notes", () => {
    const { result } = renderHook(() =>
      useInspectionFormLogic({ iuid: "ins-001" })
    );

    // Set a room to Fair condition but clear its notes
    act(() => {
      result.current.handleRoomConditionChange(ConditionRating.FAIR);
      result.current.handleNotesChange("");
    });

    expect(result.current.canSubmit).toBe(false);
  });

  it("canSubmit is true when all Fair/Poor rooms have notes", () => {
    const { result } = renderHook(() =>
      useInspectionFormLogic({ iuid: "ins-001" })
    );

    // The mock data has rooms with Fair/Poor ratings already populated with notes.
    // We need to ensure all rooms are "done" (not all N/A) and all Fair/Poor have notes.
    // The mock buildMockRooms() provides rooms where:
    //   - Rooms 0-3 have non-NA conditions with notes
    //   - Rooms 4-6 are all NA (not done)
    // So we need to mark the NA rooms as done too.
    const naRoomIndices = [4, 5, 6];

    for (const idx of naRoomIndices) {
      act(() => {
        result.current.handleSelectRoom(idx);
      });
      act(() => {
        result.current.handleRoomConditionChange(ConditionRating.GOOD);
      });
    }

    expect(result.current.canSubmit).toBe(true);
  });
});
