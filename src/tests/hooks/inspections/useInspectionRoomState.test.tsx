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

  it("initializes rooms from inspection data", () => {
    const { result } = renderHook(() =>
      useInspectionRoomState({ inspection: MOCK_INSPECTION })
    );

    expect(result.current.rooms).toHaveLength(2);
    expect(result.current.rooms[0].name).toBe("Living Room");
    expect(result.current.rooms[1].name).toBe("Kitchen");
  });

  it("recomputes room condition from items on init", () => {
    const { result } = renderHook(() =>
      useInspectionRoomState({ inspection: MOCK_INSPECTION })
    );

    // Living Room: items are GOOD + EXCELLENT → recomputed (not the raw "good" stored value)
    expect(result.current.rooms[0].condition).not.toBe(ConditionRating.NA);
  });

  it("syncs overallCondition and overallNotes from inspection", () => {
    const { result } = renderHook(() =>
      useInspectionRoomState({ inspection: MOCK_INSPECTION })
    );

    expect(result.current.overallCondition).toBe(ConditionRating.GOOD);
    expect(result.current.overallNotes).toBe("Overall good");
  });

  it("sets activeRoomIndex to 0 initially", () => {
    const { result } = renderHook(() =>
      useInspectionRoomState({ inspection: MOCK_INSPECTION })
    );

    expect(result.current.activeRoomIndex).toBe(0);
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

    it("returns all rooms even when media is empty", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      const roomsForSave = result.current.getRoomsForSave();

      expect(roomsForSave).toHaveLength(2);
      expect(roomsForSave[1].media).toHaveLength(0); // Kitchen starts with no media
    });

    it("returns only ACTIVE media when a room has both ACTIVE and PENDING entries", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      const fakeFile = new File(["data"], "new.jpg", { type: "image/jpeg" });

      act(() => {
        result.current.handleFilesChange(fakeFile);
      });

      const roomsForSave = result.current.getRoomsForSave();
      const livingRoom = roomsForSave[0];

      // Should still contain the original ACTIVE item
      expect(livingRoom.media).toHaveLength(1);
      expect(livingRoom.media[0].status).toBe(InspectionMediaStatus.ACTIVE);
    });
  });

  // ── getPendingFiles ────────────────────────────────────────────────────────

  describe("getPendingFiles", () => {
    it("returns empty array before any files are added", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      expect(result.current.getPendingFiles()).toEqual([]);
    });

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

    it("is safe to call when there are no pending files", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      expect(() => {
        act(() => {
          result.current.clearPendingFiles();
        });
      }).not.toThrow();

      expect(result.current.getPendingFiles()).toHaveLength(0);
    });
  });

  // ── handleItemConditionChange ──────────────────────────────────────────────

  describe("handleItemConditionChange", () => {
    it("updates the target item's condition", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      act(() => {
        result.current.handleItemConditionChange(0, ConditionRating.POOR);
      });

      expect(result.current.rooms[0].items[0].condition).toBe(
        ConditionRating.POOR
      );
    });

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

    it("does not affect other rooms", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      const kitchenConditionBefore = result.current.rooms[1].condition;

      act(() => {
        result.current.handleItemConditionChange(0, ConditionRating.FAIR);
      });

      expect(result.current.rooms[1].condition).toBe(kitchenConditionBefore);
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

    it("stores the original html in notes.html", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      const html = "<p>Water damage on east wall</p>";

      act(() => {
        result.current.handleNotesChange(html);
      });

      expect(result.current.rooms[0].notes?.html).toBe(html);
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

    it("handles empty string input", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      act(() => {
        result.current.handleNotesChange("");
      });

      expect(result.current.rooms[0].notes).toEqual({ text: "", html: "" });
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

    it("handleSelectRoom sets activeRoomIndex directly", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      act(() => {
        result.current.handleSelectRoom(1);
      });

      expect(result.current.activeRoomIndex).toBe(1);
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

    it("activeRoom reflects current activeRoomIndex", () => {
      const { result } = renderHook(() =>
        useInspectionRoomState({ inspection: MOCK_INSPECTION })
      );

      expect(result.current.activeRoom?.name).toBe("Living Room");

      act(() => {
        result.current.handleSelectRoom(1);
      });

      expect(result.current.activeRoom?.name).toBe("Kitchen");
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
