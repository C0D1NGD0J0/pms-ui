import { renderHook, act } from "@testing-library/react";
import { useInspectionRoomState } from "@components/Inspection/hooks/useInspectionRoomState";
import {
  InspectionMediaStatus,
  InspectionStatus,
  ConditionRating,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

// ─── URL mock ────────────────────────────────────────────────────────────────

beforeAll(() => {
  global.URL.createObjectURL = jest
    .fn()
    .mockImplementation(() => "blob:mock-url");
  global.URL.revokeObjectURL = jest.fn();
});

afterEach(() => {
  jest.clearAllMocks();
});

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_INSPECTION: IInspection = {
  _id: "insp-1",
  iuid: "ins-001",
  cuid: "client-1",
  type: InspectionType.MOVE_IN,
  status: InspectionStatus.SCHEDULED,
  leaseId: "lease-1",
  propertyId: "prop-1",
  scheduledDate: "2026-01-15T10:00:00Z",
  inspectorUid: "staff-1",
  tenantId: "tenant-1",
  createdBy: "staff-1",
  createdAt: "2026-01-10T08:00:00Z",
  updatedAt: "2026-01-10T08:00:00Z",
  media: [],
  overallCondition: ConditionRating.GOOD,
  overallNotes: { text: "Overall good", html: "Overall good" },
  rooms: [
    {
      name: "Living Room",
      condition: ConditionRating.GOOD,
      items: [
        { name: "Walls", condition: ConditionRating.GOOD },
        { name: "Floors", condition: ConditionRating.EXCELLENT },
      ],
      media: [
        {
          url: "https://s3.example.com/pic.jpg",
          status: InspectionMediaStatus.ACTIVE,
          uploadedAt: "2026-01-01",
          filename: "pic.jpg",
        },
      ],
      notes: { text: "All good", html: "All good" },
    },
    {
      name: "Kitchen",
      condition: ConditionRating.NA,
      items: [{ name: "Appliances", condition: ConditionRating.NA }],
      media: [],
    },
  ],
};

/** Minimal inspection with all rooms having a rated, non-NA condition and at least 1 photo */
const COMPLETEABLE_INSPECTION: IInspection = {
  ...MOCK_INSPECTION,
  rooms: [
    {
      name: "Living Room",
      condition: ConditionRating.GOOD,
      items: [{ name: "Walls", condition: ConditionRating.GOOD }],
      media: [
        {
          url: "https://s3.example.com/a.jpg",
          status: InspectionMediaStatus.ACTIVE,
          uploadedAt: "2026-01-01",
          filename: "a.jpg",
        },
      ],
      notes: { text: "Looks good", html: "Looks good" },
    },
    {
      name: "Kitchen",
      condition: ConditionRating.GOOD,
      items: [{ name: "Appliances", condition: ConditionRating.GOOD }],
      media: [
        {
          url: "https://s3.example.com/b.jpg",
          status: InspectionMediaStatus.ACTIVE,
          uploadedAt: "2026-01-01",
          filename: "b.jpg",
        },
      ],
      notes: { text: "Clean", html: "Clean" },
    },
  ],
};

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("useInspectionRoomState", () => {
  // ── Initialization ─────────────────────────────────────────────────────────

  it("syncs overallCondition and overallNotes from inspection", () => {
    const { result } = renderHook(() =>
      useInspectionRoomState({ inspection: MOCK_INSPECTION })
    );

    expect(result.current.overallCondition).toBe(ConditionRating.GOOD);
    expect(result.current.overallNotes).toBe("Overall good");
  });

  it("does not initialize when inspection is undefined", () => {
    const { result } = renderHook(() =>
      useInspectionRoomState({ inspection: undefined })
    );

    expect(result.current.rooms).toHaveLength(0);
  });

  // ── getRoomsForSave ────────────────────────────────────────────────────────

  describe("getRoomsForSave", () => {
    it("strips media items with status PENDING, keeps ACTIVE items", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      // Add a pending file to the active room (Living Room)
      const fakeFile = new File(["content"], "photo.jpg", {
        type: "image/jpeg",
      });

      act(() => {
        result.current.handleFilesChange(fakeFile);
      });

      const roomsForSave = result.current.getRoomsForSave();

      // Living Room originally has 1 ACTIVE media item — the newly added PENDING one should be gone
      const livingRoom = roomsForSave[0];
      expect(
        livingRoom.media.every(
          (m) => m.status !== InspectionMediaStatus.PENDING
        )
      ).toBe(true);
      expect(
        livingRoom.media.some((m) => m.status === InspectionMediaStatus.ACTIVE)
      ).toBe(true);
    });
  });

  // ── getPendingFiles ────────────────────────────────────────────────────────

  describe("getPendingFiles", () => {
    it("returns { roomIndex, file, previewUrl }[] after handleFilesChange", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      const file1 = new File(["a"], "photo1.jpg", { type: "image/jpeg" });
      const file2 = new File(["b"], "photo2.jpg", { type: "image/jpeg" });

      act(() => {
        result.current.handleFilesChange([file1, file2]);
      });

      const pending = result.current.getPendingFiles();

      expect(pending).toHaveLength(2);
      expect(pending[0]).toEqual({
        roomIndex: 0,
        file: file1,
        previewUrl: "blob:mock-url",
      });
      expect(pending[1]).toEqual({
        roomIndex: 0,
        file: file2,
        previewUrl: "blob:mock-url",
      });
    });

    it("tracks files per room index when active room changes", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      const fileA = new File(["a"], "room0.jpg", { type: "image/jpeg" });
      const fileB = new File(["b"], "room1.jpg", { type: "image/jpeg" });

      act(() => {
        result.current.handleFilesChange(fileA);
      });

      act(() => {
        result.current.handleSelectRoom(1);
      });

      act(() => {
        result.current.handleFilesChange(fileB);
      });

      const pending = result.current.getPendingFiles();

      expect(pending).toHaveLength(2);
      expect(pending.find((p) => p.roomIndex === 0)?.file).toBe(fileA);
      expect(pending.find((p) => p.roomIndex === 1)?.file).toBe(fileB);
    });

    it("accepts a single File (not an array)", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      const singleFile = new File(["x"], "single.jpg", { type: "image/jpeg" });

      act(() => {
        result.current.handleFilesChange(singleFile);
      });

      const pending = result.current.getPendingFiles();

      expect(pending).toHaveLength(1);
      expect(pending[0].file).toBe(singleFile);
    });
  });

  // ── clearPendingFiles ──────────────────────────────────────────────────────

  describe("clearPendingFiles", () => {
    it("empties the pending files list", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      const file = new File(["x"], "pic.jpg", { type: "image/jpeg" });

      act(() => {
        result.current.handleFilesChange(file);
      });

      expect(result.current.getPendingFiles()).toHaveLength(1);

      act(() => {
        result.current.clearPendingFiles();
      });

      expect(result.current.getPendingFiles()).toHaveLength(0);
    });
  });

  // ── handleItemConditionChange ──────────────────────────────────────────────

  describe("handleItemConditionChange", () => {
    it("recomputes room condition after item change", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      // Change both items to EXCELLENT so room should recompute to EXCELLENT
      act(() => {
        result.current.handleItemConditionChange(0, ConditionRating.EXCELLENT);
      });
      act(() => {
        result.current.handleItemConditionChange(1, ConditionRating.EXCELLENT);
      });

      expect(result.current.rooms[0].condition).toBe(ConditionRating.EXCELLENT);
    });

    it("falls back to NA when condition is falsy", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      act(() => {
        result.current.handleItemConditionChange(
          0,
          "" as unknown as ConditionRating
        );
      });

      expect(result.current.rooms[0].items[0].condition).toBe(
        ConditionRating.NA
      );
    });
  });

  // ── handleNotesChange ─────────────────────────────────────────────────────

  describe("handleNotesChange", () => {
    it("stores plain text (stripped html) in notes.text", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      act(() => {
        result.current.handleNotesChange("<p>Water damage on east wall</p>");
      });

      expect(result.current.rooms[0].notes?.text).toBe(
        "Water damage on east wall"
      );
    });

    it("applies to the currently active room only", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      act(() => {
        result.current.handleSelectRoom(1);
      });

      act(() => {
        result.current.handleNotesChange("Kitchen looks clean");
      });

      expect(result.current.rooms[1].notes?.text).toBe("Kitchen looks clean");
      // Living Room notes should be unchanged from init
      expect(result.current.rooms[0].notes?.text).toBe("All good");
    });
  });

  // ── canSubmit ─────────────────────────────────────────────────────────────

  describe("canSubmit", () => {
    it("is false when some rooms have NA condition (not done)", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      // Kitchen starts with NA condition → not done → canSubmit false
      expect(result.current.canSubmit).toBe(false);
    });

    it("is false when a room is done but has no photos", () => {
      const inspectionNoPhotos: IInspection = {
        ...COMPLETEABLE_INSPECTION,
        rooms: [
          {
            ...COMPLETEABLE_INSPECTION.rooms[0],
            media: [],
          },
          COMPLETEABLE_INSPECTION.rooms[1],
        ],
      };

      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: inspectionNoPhotos })
      );

      expect(result.current.canSubmit).toBe(false);
    });

    it("is false when a damaged room has notes but fewer than 2 photos", () => {
      const inspectionDamaged: IInspection = {
        ...MOCK_INSPECTION,
        rooms: [
          {
            name: "Living Room",
            condition: ConditionRating.POOR,
            items: [{ name: "Walls", condition: ConditionRating.POOR }],
            media: [
              {
                url: "https://s3.example.com/a.jpg",
                status: InspectionMediaStatus.ACTIVE,
                uploadedAt: "2026-01-01",
                filename: "a.jpg",
              },
            ],
            notes: { text: "Damage noted", html: "Damage noted" },
          },
        ],
      };

      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: inspectionDamaged })
      );

      expect(result.current.canSubmit).toBe(false);
    });

    it("is false when a damaged room is missing notes", () => {
      const inspectionMissingNotes: IInspection = {
        ...MOCK_INSPECTION,
        rooms: [
          {
            name: "Living Room",
            condition: ConditionRating.POOR,
            items: [{ name: "Walls", condition: ConditionRating.POOR }],
            media: [
              {
                url: "https://s3.example.com/a.jpg",
                status: InspectionMediaStatus.ACTIVE,
                uploadedAt: "2026-01-01",
                filename: "a.jpg",
              },
              {
                url: "https://s3.example.com/b.jpg",
                status: InspectionMediaStatus.ACTIVE,
                uploadedAt: "2026-01-01",
                filename: "b.jpg",
              },
            ],
            notes: { text: "", html: "" },
          },
        ],
      };

      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: inspectionMissingNotes })
      );

      expect(result.current.canSubmit).toBe(false);
    });

    it("is true when all rooms are done, have photos, and damaged rooms have notes", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: COMPLETEABLE_INSPECTION })
      );

      expect(result.current.canSubmit).toBe(true);
    });
  });

  // ── Navigation ─────────────────────────────────────────────────────────────

  describe("navigation", () => {
    it("handleNext increments activeRoomIndex", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      act(() => {
        result.current.handleNext();
      });

      expect(result.current.activeRoomIndex).toBe(1);
    });

    it("handleNext does not go beyond the last room", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      act(() => {
        result.current.handleNext();
      });
      act(() => {
        result.current.handleNext();
      });

      expect(result.current.activeRoomIndex).toBe(1); // stays at last index
    });

    it("handlePrev decrements activeRoomIndex", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      act(() => {
        result.current.handleNext();
      });
      act(() => {
        result.current.handlePrev();
      });

      expect(result.current.activeRoomIndex).toBe(0);
    });

    it("handlePrev does not go below 0", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      act(() => {
        result.current.handlePrev();
      });

      expect(result.current.activeRoomIndex).toBe(0);
    });
  });

  // ── Computed values ────────────────────────────────────────────────────────

  describe("computed values", () => {
    it("completedCount reflects rooms that are done", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      // Living Room items have non-NA conditions → done. Kitchen item is NA → not done.
      expect(result.current.completedCount).toBe(1);
    });

    it("totalPhotos sums media across all rooms", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      // Living Room has 1 photo, Kitchen has 0 → total = 1
      expect(result.current.totalPhotos).toBe(1);
    });

    it("itemsRated counts non-NA items across all rooms", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      // Living Room: 2 non-NA items. Kitchen: 1 NA item → itemsRated = 2
      expect(result.current.itemsRated).toBe(2);
    });

    it("allRoomsDone is false when not all rooms satisfy isRoomDone", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      expect(result.current.allRoomsDone).toBe(false);
    });
  });
});

describe("useInspectionRoomState — saving picked photos", () => {
  const savedPhoto = {
    url: "https://s3.example.com/new.jpg",
    key: "rooms/new.jpg",
    status: InspectionMediaStatus.ACTIVE,
    uploadedAt: "2026-02-01",
    filename: "new.jpg",
  };

  it("marks local previews with the upload status of the save", () => {
    const file = new File(["a"], "new.jpg", { type: "image/jpeg" });
    const { result, rerender } = renderHook(
      ({ pendingMedia }) =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION, pendingMedia }),
      { initialProps: { pendingMedia: [] as any[] } }
    );
    act(() => result.current.handleFilesChange([file]));

    rerender({
      pendingMedia: [
        { id: "p1", file, url: "blob:mock-url", status: "failed" },
      ],
    });

    const preview = result.current.rooms[0].media[1];
    expect(preview.uploadStatus).toBe("failed");
    // The UI-only status never reaches the saved rooms
    expect(result.current.getRoomsForSave()[0].media).toHaveLength(1);
  });

  it("swaps submitted previews for the saved media and revokes them", () => {
    const { result } = renderHook(() =>
      useInspectionRoomState({ inspection: MOCK_INSPECTION })
    );
    act(() =>
      result.current.handleFilesChange([
        new File(["a"], "new.jpg", { type: "image/jpeg" }),
      ])
    );

    act(() =>
      result.current.applySavedRooms([
        {
          ...MOCK_INSPECTION.rooms[0],
          media: [MOCK_INSPECTION.rooms[0].media[0], savedPhoto],
        },
      ])
    );

    expect(result.current.rooms[0].media).toEqual([
      MOCK_INSPECTION.rooms[0].media[0],
      savedPhoto,
    ]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });
});
