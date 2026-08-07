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
  [InspectionStatus.CANCELLED]: "error",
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

// ─── Type display labels + badge mapping ────────────────────────────────────

export const INSPECTION_TYPE_LABELS: Record<InspectionType, string> = {
  [InspectionType.MOVE_IN]: "Move-In",
  [InspectionType.MOVE_OUT]: "Move-Out",
  [InspectionType.ROUTINE]: "Routine",
};

export const INSPECTION_TYPE_BADGE: Record<
  InspectionType,
  StatusBadgeProps["status"]
> = {
  [InspectionType.MOVE_IN]: "success",
  [InspectionType.MOVE_OUT]: "active",
  [InspectionType.ROUTINE]: "pending",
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
  return roomHasDamage(room) && !room.notes?.text?.trim();
}

const MIN_DAMAGE_PHOTOS = 2;
export const MAX_DAMAGE_PHOTOS = 4;

function roomHasDamage(room: IInspectionRoom): boolean {
  return (
    room.condition === ConditionRating.FAIR ||
    room.condition === ConditionRating.POOR ||
    room.items.some(
      (i) =>
        i.condition === ConditionRating.FAIR ||
        i.condition === ConditionRating.POOR
    )
  );
}

/**
 * Returns true if a room has damage (Fair/Poor) but fewer than 2 photos.
 */
export function roomNeedsPhotos(room: IInspectionRoom): boolean {
  return roomHasDamage(room) && (room.media?.length || 0) < MIN_DAMAGE_PHOTOS;
}

/**
 * Returns true if a room has reached the max photo limit (4).
 */
export function roomAtPhotoLimit(room: IInspectionRoom): boolean {
  return (room.media?.length || 0) >= MAX_DAMAGE_PHOTOS;
}

// ─── Populated field accessors ──────────────────────────────────────────────
// The API returns union types (string | populated object) depending on
// whether the field was populated. These helpers safely extract values.

export function getPropertyTitle(inspection: IInspection): string {
  if (typeof inspection.propertyId === "object") {
    return inspection.propertyId.name || "Unknown";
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
  if (inspection.inspectorInfo) {
    return `${inspection.inspectorInfo.firstName} ${inspection.inspectorInfo.lastName}`;
  }
  return "—";
}

export function getInspectorEmail(inspection: IInspection): string {
  if (inspection.inspectorInfo) {
    return inspection.inspectorInfo.email || "—";
  }
  return "—";
}

export function getTenantName(inspection: IInspection): string {
  if (typeof inspection.tenantId === "object") {
    const info = inspection.tenantId.profile?.personalInfo;
    if (info) return `${info.firstName} ${info.lastName}`;
  }
  return "—";
}

export function getTenantEmail(inspection: IInspection): string {
  if (typeof inspection.tenantId === "object") {
    return inspection.tenantId.email || "—";
  }
  return "—";
}
