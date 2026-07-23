import { StatusBadgeProps } from "@components/Badge/StatusBadge";
import {
  InspectionStatus,
  ConditionRating,
  IInspectionRoom,
  InspectionType,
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
