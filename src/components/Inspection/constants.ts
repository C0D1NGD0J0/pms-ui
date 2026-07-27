import { StatusBadgeProps } from "@components/Badge/StatusBadge";
import {
  InspectionStatus,
  ConditionRating,
  IInspectionRoom,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

// ─── Status → StatusBadge mapping ───────────────────────────────────────────

export const INSPECTION_STATUS_BADGE: Record<
  InspectionStatus,
  StatusBadgeProps["status"]
> = {
  [InspectionStatus.SCHEDULED]: "pending",
  [InspectionStatus.IN_PROGRESS]: "in-progress",
  [InspectionStatus.SUBMITTED]: "warning",
  [InspectionStatus.APPROVED]: "success",
  [InspectionStatus.DISPUTED]: "error",
  [InspectionStatus.CANCELLED]: "inactive",
};

// ─── Status display labels ──────────────────────────────────────────────────

export const INSPECTION_STATUS_LABELS: Record<InspectionStatus, string> = {
  [InspectionStatus.SCHEDULED]: "Scheduled",
  [InspectionStatus.IN_PROGRESS]: "In Progress",
  [InspectionStatus.SUBMITTED]: "Submitted",
  [InspectionStatus.APPROVED]: "Approved",
  [InspectionStatus.DISPUTED]: "Disputed",
  [InspectionStatus.CANCELLED]: "Cancelled",
};

// ─── Type display labels ────────────────────────────────────────────────────

export const INSPECTION_TYPE_LABELS: Record<InspectionType, string> = {
  [InspectionType.MOVE_IN]: "Move-In",
  [InspectionType.MOVE_OUT]: "Move-Out",
  [InspectionType.ROUTINE]: "Routine",
};

// ─── Condition rating options (for CustomDropdown) ──────────────────────────

export const CONDITION_RATING_OPTIONS = [
  { value: ConditionRating.EXCELLENT, label: "Excellent" },
  { value: ConditionRating.GOOD, label: "Good" },
  { value: ConditionRating.FAIR, label: "Fair" },
  { value: ConditionRating.POOR, label: "Poor" },
  { value: ConditionRating.NA, label: "N/A" },
];

// ─── Condition → StatusBadge mapping ─────────────────────────────────────────

export const CONDITION_STATUS_BADGE: Record<
  ConditionRating,
  { status: StatusBadgeProps["status"]; label: string }
> = {
  [ConditionRating.EXCELLENT]: { status: "success", label: "Excellent" },
  [ConditionRating.GOOD]: { status: "success", label: "Good" },
  [ConditionRating.FAIR]: { status: "warning", label: "Fair" },
  [ConditionRating.POOR]: { status: "error", label: "Poor" },
  [ConditionRating.NA]: { status: "inactive", label: "N/A" },
};

// ─── Room → icon mapping ────────────────────────────────────────────────────

const ROOM_ICON_MAP: Record<string, string> = {
  living: "bx-home",
  kitchen: "bx-restaurant",
  bathroom: "bx-bath",
  bath: "bx-bath",
  bedroom: "bx-bed",
  bed: "bx-bed",
  dining: "bx-food-menu",
  garage: "bx-car",
  laundry: "bx-droplet",
  office: "bx-briefcase",
  closet: "bx-closet",
  basement: "bx-layer",
  attic: "bx-layer",
  patio: "bx-sun",
  balcony: "bx-sun",
};

export function getRoomIcon(roomName: string): string {
  const lower = roomName.toLowerCase();

  for (const [key, icon] of Object.entries(ROOM_ICON_MAP)) {
    if (lower.includes(key)) return icon;
  }

  return "bx-door-open";
}

// ─── Room helpers ───────────────────────────────────────────────────────────

export function isRoomDone(room: IInspectionRoom): boolean {
  return (
    room.condition !== ConditionRating.NA ||
    room.items.some((item) => item.condition !== ConditionRating.NA)
  );
}

/**
 * Returns true if a room has Fair/Poor ratings but no notes.
 * Used to block submission until the user documents the issues.
 */
export function roomNeedsNotes(room: IInspectionRoom): boolean {
  const hasFairOrPoor =
    room.condition === ConditionRating.FAIR ||
    room.condition === ConditionRating.POOR ||
    room.items.some(
      (i) =>
        i.condition === ConditionRating.FAIR ||
        i.condition === ConditionRating.POOR
    );

  return hasFairOrPoor && !room.notes?.text?.trim();
}

// ─── Populated field accessors ──────────────────────────────────────────────
// The API returns union types (string | populated object) depending on
// whether the field was populated. These helpers safely extract values.

export function getPropertyTitle(inspection: IInspection): string {
  if (typeof inspection.propertyId === "object") {
    return inspection.propertyId.title || "Unknown";
  }
  return "Unknown";
}

export function getUnitNumber(inspection: IInspection): string {
  if (typeof inspection.leaseId === "object") {
    return inspection.leaseId.propertyUnitId?.unitNumber || "—";
  }
  return "—";
}

export function getInspectorName(inspection: IInspection): string {
  if (typeof inspection.inspectorId === "object") {
    return `${inspection.inspectorId.firstName} ${inspection.inspectorId.lastName}`;
  }
  return "—";
}

export function getInspectorEmail(inspection: IInspection): string {
  if (typeof inspection.inspectorId === "object") {
    return inspection.inspectorId.email || "—";
  }
  return "—";
}

export function getTenantName(inspection: IInspection): string {
  if (typeof inspection.tenantId === "object") {
    return `${inspection.tenantId.firstName} ${inspection.tenantId.lastName}`;
  }
  return "—";
}

export function getTenantEmail(inspection: IInspection): string {
  if (typeof inspection.tenantId === "object") {
    return inspection.tenantId.email || "—";
  }
  return "—";
}

// ─── Mock room data (shared by PM edit + tenant fill-out hooks) ────────────

export function buildMockRooms(): IInspectionRoom[] {
  return [
    {
      name: "Living Room",
      condition: ConditionRating.EXCELLENT,
      notes: { text: "All surfaces clean and undamaged." },
      items: [
        { name: "Walls", condition: ConditionRating.EXCELLENT },
        { name: "Flooring", condition: ConditionRating.GOOD },
        { name: "Windows", condition: ConditionRating.EXCELLENT },
        { name: "Light Fixtures", condition: ConditionRating.GOOD },
        { name: "Outlets", condition: ConditionRating.EXCELLENT },
      ],
      media: [],
    },
    {
      name: "Kitchen",
      condition: ConditionRating.GOOD,
      notes: { text: "Minor wear on countertops. Appliances functional." },
      items: [
        { name: "Countertops", condition: ConditionRating.FAIR },
        { name: "Cabinets", condition: ConditionRating.GOOD },
        { name: "Sink", condition: ConditionRating.GOOD },
        { name: "Appliances", condition: ConditionRating.GOOD },
        { name: "Flooring", condition: ConditionRating.GOOD },
        { name: "Backsplash", condition: ConditionRating.EXCELLENT },
      ],
      media: [],
    },
    {
      name: "Bedroom",
      condition: ConditionRating.GOOD,
      notes: { text: "Closet door slightly off track." },
      items: [
        { name: "Walls", condition: ConditionRating.GOOD },
        { name: "Flooring", condition: ConditionRating.GOOD },
        { name: "Closet", condition: ConditionRating.FAIR },
        { name: "Windows", condition: ConditionRating.EXCELLENT },
        { name: "Light Fixtures", condition: ConditionRating.GOOD },
      ],
      media: [],
    },
    {
      name: "Bathroom",
      condition: ConditionRating.FAIR,
      notes: { text: "Grout needs resealing around tub." },
      items: [
        { name: "Toilet", condition: ConditionRating.GOOD },
        { name: "Sink/Vanity", condition: ConditionRating.GOOD },
        { name: "Tub/Shower", condition: ConditionRating.FAIR },
        { name: "Tile", condition: ConditionRating.FAIR },
        { name: "Mirror", condition: ConditionRating.EXCELLENT },
      ],
      media: [],
    },
  ];
}
