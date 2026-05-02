import { LeaseStatusEnum } from "@interfaces/lease.interface";
import type { StatusBadgeProps } from "@components/Badge/StatusBadge";
import type {
  MRAvailabilityWindow,
  MRWorkOrderStatus,
  MRCategory,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

// ── Maintenance / Service Request ─────────────────────────────────────────────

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
  awaiting_invoice: "Awaiting Invoice",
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

// ── Work Order ────────────────────────────────────────────────────────────────

export const WO_STATUS_BADGE: Record<
  MRWorkOrderStatus,
  "warning" | "completed" | "inactive"
> = {
  pending_review: "warning",
  approved: "completed",
  rejected: "inactive",
};

export const WO_STATUS_LABEL: Record<MRWorkOrderStatus, string> = {
  pending_review: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
};

// ── Invoice ───────────────────────────────────────────────────────────────────

export const INVOICE_STATUS_MAP: Record<string, StatusBadgeProps["status"]> = {
  paid: "completed",
  approved: "active",
  pending: "warning",
  rejected: "error",
};

// ── Lease ─────────────────────────────────────────────────────────────────────

export const LEASE_STATUS_BADGE_MAP: Record<
  LeaseStatusEnum,
  { status: StatusBadgeProps["status"]; label: string }
> = {
  [LeaseStatusEnum.ACTIVE]: { status: "active", label: "Active" },
  [LeaseStatusEnum.PENDING_SIGNATURE]: {
    status: "warning",
    label: "Pending Signature",
  },
  [LeaseStatusEnum.DRAFT]: { status: "inactive", label: "Draft" },
  [LeaseStatusEnum.DRAFT_RENEWAL]: {
    status: "in-progress",
    label: "Draft Renewal",
  },
  [LeaseStatusEnum.EXPIRED]: { status: "completed", label: "Expired" },
  [LeaseStatusEnum.TERMINATED]: { status: "error", label: "Terminated" },
  [LeaseStatusEnum.CANCELLED]: { status: "error", label: "Cancelled" },
};

// ── Payment ───────────────────────────────────────────────────────────────────

export const PAYMENT_STATUS_BADGE_MAP: Record<
  string,
  { status: StatusBadgeProps["status"]; label: string }
> = {
  pending: { status: "warning", label: "Pending" },
  paid: { status: "completed", label: "Paid" },
  overdue: { status: "error", label: "Overdue" },
  failed: { status: "error", label: "Failed" },
  cancelled: { status: "inactive", label: "Cancelled" },
  refunded: { status: "active", label: "Refunded" },
};

// ── Payout ─────────────────────────────────────────────────────────────────────

export const PAYOUT_STATUS_LABEL: Record<string, string> = {
  paid: "Paid",
  pending: "Pending",
  in_transit: "In Transit",
  canceled: "Canceled",
  failed: "Failed",
};

// ── Communication Notes ───────────────────────────────────────────────────────

export const NOTE_ROLE_LABEL: Record<string, string> = {
  tenant: "Tenant",
  pm: "Property Manager",
  vendor: "Vendor",
};
