import { LeaseStatusEnum } from "@interfaces/lease.interface";
import { GuestPassStatus } from "@interfaces/guestPass.interface";
import type { StatusBadgeProps } from "@components/Badge/StatusBadge";
import type { FacilityBalanceStatus } from "@interfaces/facility.interface";
import type {
  MRAvailabilityWindow,
  MRWorkOrderStatus,
  MRAIAnalysis,
  MRCategory,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

export const MR_STATUS_BADGE_MAP: Record<MRStatus, StatusBadgeProps["status"]> =
  {
    pending: "warning",
    open: "active",
    assigned: "pending",
    in_progress: "in-progress",
    awaiting_invoice: "warning",
    completed: "completed",
    cancelled: "inactive",
  };

export const MR_STATUS_LABEL: Record<MRStatus, string> = {
  pending: "Pending",
  open: "Open",
  assigned: "Assigned",
  in_progress: "In Progress",
  awaiting_invoice: "Pending Review",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const MR_CATEGORY_LABEL: Record<MRCategory, string> = {
  plumbing: "Plumbing",
  electrical: "Electrical",
  hvac: "HVAC",
  appliance: "Appliance",
  structural: "Structural",
  cosmetic: "Cosmetic",
  pest_control: "Pest Control",
  landscaping: "Landscaping",
  general: "General",
  other: "Other",
};

export const MR_PRIORITY_LABEL: Record<MRPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const MR_AVAILABILITY_LABEL: Record<MRAvailabilityWindow, string> = {
  morning: "Morning (8am–12pm)",
  afternoon: "Afternoon (12pm–5pm)",
  evening: "Evening (5pm–8pm)",
  all_day: "All Day",
  weekdays_only: "Weekdays Only",
  weekends_only: "Weekends Only",
};

export const WO_STATUS_BADGE: Record<
  MRWorkOrderStatus,
  "warning" | "completed" | "error"
> = {
  pending_review: "warning",
  approved: "completed",
  rejected: "error",
};

export const WO_STATUS_LABEL: Record<MRWorkOrderStatus, string> = {
  pending_review: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
};

export const INVOICE_STATUS_MAP: Record<string, StatusBadgeProps["status"]> = {
  paid: "completed",
  approved: "active",
  pending: "warning",
  rejected: "error",
};

export const LEASE_STATUS_BADGE_MAP: Record<
  LeaseStatusEnum,
  { status: StatusBadgeProps["status"]; label: string }
> = {
  [LeaseStatusEnum.ACTIVE]: { status: "active", label: "Active" },
  [LeaseStatusEnum.PENDING_SIGNATURE]: {
    status: "warning",
    label: "Pending Signature",
  },
  [LeaseStatusEnum.READY_FOR_SIGNATURE]: {
    status: "in-progress",
    label: "Ready for Signature",
  },
  [LeaseStatusEnum.DRAFT]: { status: "inactive", label: "Draft" },
  [LeaseStatusEnum.DRAFT_RENEWAL]: {
    status: "in-progress",
    label: "Draft Renewal",
  },
  [LeaseStatusEnum.EXPIRED]: { status: "completed", label: "Expired" },
  [LeaseStatusEnum.CANCELLED]: { status: "error", label: "Cancelled" },
  [LeaseStatusEnum.TERMINATED]: { status: "error", label: "Terminated" },
};

export const PAYMENT_STATUS_BADGE_MAP: Record<
  string,
  { status: StatusBadgeProps["status"]; label: string }
> = {
  failed: { status: "error", label: "Failed" },
  paid: { status: "completed", label: "Paid" },
  overdue: { status: "error", label: "Overdue" },
  pending: { status: "warning", label: "Pending" },
  refunded: { status: "active", label: "Refunded" },
  cancelled: { status: "inactive", label: "Cancelled" },
  pending_refund: { status: "in-progress", label: "Pending Refund" },
  processing: { status: "warning", label: "Processing" },
};

// Labels come from the `facility.status` translations
export const FACILITY_BALANCE_BADGE_MAP: Record<
  FacilityBalanceStatus,
  StatusBadgeProps["status"]
> = {
  healthy: "success",
  low: "warning",
  owing: "error",
  settled: "inactive",
};

/** Card colour for a wallet's balance: owing is danger, low a warning, healthy success. */
export const facilityStatusColor = (
  status: FacilityBalanceStatus
): "danger" | "warning" | "success" | "default" =>
  status === "owing"
    ? "danger"
    : status === "low"
      ? "warning"
      : status === "settled"
        ? "default"
        : "success";

export const PAYOUT_STATUS_LABEL: Record<string, string> = {
  paid: "Paid",
  failed: "Failed",
  pending: "Pending",
  canceled: "Canceled",
  in_transit: "In Transit",
};

export const NOTE_ROLE_LABEL: Record<string, string> = {
  vendor: "Vendor",
  tenant: "Tenant",
  pm: "Property Manager",
};

export const GP_STATUS_BADGE_MAP: Record<
  GuestPassStatus,
  { status: StatusBadgeProps["status"]; label: string }
> = {
  [GuestPassStatus.PENDING]: { status: "pending", label: "Pending" },
  [GuestPassStatus.ACTIVE]: { status: "active", label: "Active" },
  [GuestPassStatus.USED]: { status: "completed", label: "Used" },
  [GuestPassStatus.EXPIRED]: { status: "inactive", label: "Expired" },
  [GuestPassStatus.REVOKED]: { status: "error", label: "Revoked" },
};

export const GP_STATUS_LABEL: Record<GuestPassStatus, string> = {
  [GuestPassStatus.PENDING]: "Pending",
  [GuestPassStatus.ACTIVE]: "Active",
  [GuestPassStatus.USED]: "Used",
  [GuestPassStatus.EXPIRED]: "Expired",
  [GuestPassStatus.REVOKED]: "Revoked",
};

export const OCCUPANCY_STATUS_LABEL: Record<
  string,
  { label: string; status: StatusBadgeProps["status"] }
> = {
  vacant: {
    label: "Vacant",
    status: "inactive",
  },
  occupied: {
    label: "Occupied",
    status: "active",
  },
  partially_occupied: {
    label: "Partially Occupied",
    status: "warning",
  },
};

export type AITriageStatus =
  | "none"
  | "analyzing"
  | "ready"
  | "accepted"
  | "dismissed";

export function getAITriageStatus(
  ai?: Pick<MRAIAnalysis, "accepted" | "confidence" | "processedAt">
): AITriageStatus {
  if (!ai) return "none";
  if (ai.accepted === true) return "accepted";
  if (ai.accepted === false) return "dismissed";
  if (ai.confidence != null && ai.confidence > 0) return "ready";
  if (ai.processedAt == null) return "analyzing";
  return "none";
}

export const AI_TRIAGE_BADGE_MAP: Record<
  AITriageStatus,
  { status: StatusBadgeProps["status"]; label: string }
> = {
  analyzing: { status: "in-progress", label: "Analyzing" },
  ready: { status: "warning", label: "Review" },
  accepted: { status: "active", label: "Applied" },
  dismissed: { status: "inactive", label: "Dismissed" },
  none: { status: "inactive", label: "" },
};
