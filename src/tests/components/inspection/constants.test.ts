import { IInspectionRoom } from "@interfaces/inspection.interface";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
} from "@interfaces/inspection.interface";
import {
  CONDITION_RATING_OPTIONS,
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUS_BADGE,
  CONDITION_STATUS_BADGE,
  INSPECTION_TYPE_LABELS,
  getRoomIcon,
  isRoomDone,
} from "@components/Inspection/constants";

describe("Inspection Constants", () => {
  describe("INSPECTION_STATUS_BADGE", () => {
    it("maps every InspectionStatus to a valid badge status", () => {
      const validStatuses = [
        "active",
        "pending",
        "completed",
        "in-progress",
        "error",
        "warning",
        "success",
        "inactive",
      ];

      for (const status of Object.values(InspectionStatus)) {
        expect(validStatuses).toContain(INSPECTION_STATUS_BADGE[status]);
      }
    });

    it("maps all enum values", () => {
      expect(Object.keys(INSPECTION_STATUS_BADGE)).toHaveLength(
        Object.keys(InspectionStatus).length
      );
    });
  });

  describe("INSPECTION_STATUS_LABELS", () => {
    it("provides a label for every status", () => {
      for (const status of Object.values(InspectionStatus)) {
        expect(INSPECTION_STATUS_LABELS[status]).toBeTruthy();
        expect(typeof INSPECTION_STATUS_LABELS[status]).toBe("string");
      }
    });
  });

  describe("INSPECTION_TYPE_LABELS", () => {
    it("provides a label for every type", () => {
      for (const type of Object.values(InspectionType)) {
        expect(INSPECTION_TYPE_LABELS[type]).toBeTruthy();
      }
    });

    it("returns human-readable labels", () => {
      expect(INSPECTION_TYPE_LABELS[InspectionType.MOVE_IN]).toBe("Move-In");
      expect(INSPECTION_TYPE_LABELS[InspectionType.MOVE_OUT]).toBe("Move-Out");
      expect(INSPECTION_TYPE_LABELS[InspectionType.ROUTINE]).toBe("Routine");
    });
  });

  describe("CONDITION_RATING_OPTIONS", () => {
    it("has an option for every ConditionRating", () => {
      const values = CONDITION_RATING_OPTIONS.map((o) => o.value);
      for (const rating of Object.values(ConditionRating)) {
        expect(values).toContain(rating);
      }
    });

    it("each option has a value and label", () => {
      for (const option of CONDITION_RATING_OPTIONS) {
        expect(option.value).toBeTruthy();
        expect(option.label).toBeTruthy();
      }
    });
  });

  describe("CONDITION_STATUS_BADGE", () => {
    it("maps every ConditionRating to a status and label", () => {
      for (const rating of Object.values(ConditionRating)) {
        const mapping = CONDITION_STATUS_BADGE[rating];
        expect(mapping).toBeDefined();
        expect(mapping.status).toBeTruthy();
        expect(mapping.label).toBeTruthy();
      }
    });

    it("maps excellent/good to success", () => {
      expect(CONDITION_STATUS_BADGE[ConditionRating.EXCELLENT].status).toBe(
        "success"
      );
      expect(CONDITION_STATUS_BADGE[ConditionRating.GOOD].status).toBe(
        "success"
      );
    });

    it("maps fair to warning", () => {
      expect(CONDITION_STATUS_BADGE[ConditionRating.FAIR].status).toBe(
        "warning"
      );
    });

    it("maps poor to error", () => {
      expect(CONDITION_STATUS_BADGE[ConditionRating.POOR].status).toBe("error");
    });

    it("maps na to inactive", () => {
      expect(CONDITION_STATUS_BADGE[ConditionRating.NA].status).toBe(
        "inactive"
      );
    });
  });

  describe("getRoomIcon", () => {
    it("returns correct icon for known room names", () => {
      expect(getRoomIcon("Living Room")).toBe("bx-home");
      expect(getRoomIcon("Kitchen")).toBe("bx-restaurant");
      expect(getRoomIcon("Bathroom 1")).toBe("bx-bath");
      expect(getRoomIcon("Bedroom 2")).toBe("bx-bed");
      expect(getRoomIcon("Master Bathroom")).toBe("bx-bath");
    });

    it("is case-insensitive", () => {
      expect(getRoomIcon("KITCHEN")).toBe("bx-restaurant");
      expect(getRoomIcon("living room")).toBe("bx-home");
    });

    it("returns fallback icon for unknown rooms", () => {
      expect(getRoomIcon("Utility Room")).toBe("bx-door-open");
      expect(getRoomIcon("Mudroom")).toBe("bx-door-open");
    });
  });

  describe("isRoomDone", () => {
    const makeRoom = (
      condition: ConditionRating,
      itemConditions: ConditionRating[] = []
    ): IInspectionRoom => ({
      name: "Test Room",
      condition,
      items: itemConditions.map((c, i) => ({
        name: `Item ${i}`,
        condition: c,
      })),
      media: [],
    });

    it("returns false when room and all items are N/A", () => {
      expect(
        isRoomDone(
          makeRoom(ConditionRating.NA, [ConditionRating.NA, ConditionRating.NA])
        )
      ).toBe(false);
    });

    it("returns true when room condition is set", () => {
      expect(
        isRoomDone(makeRoom(ConditionRating.GOOD, [ConditionRating.NA]))
      ).toBe(true);
    });

    it("returns true when any item condition is set", () => {
      expect(
        isRoomDone(
          makeRoom(ConditionRating.NA, [
            ConditionRating.NA,
            ConditionRating.FAIR,
          ])
        )
      ).toBe(true);
    });
  });
});
