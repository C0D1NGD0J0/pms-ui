import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import type { TimelineItem } from "@components/Timeline";
import type { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";

/**
 * Semantic portal-role constants for service request timeline and layout.
 * These are NOT auth-system role values — they map 3 portal groups:
 *   PM: manager / admin / staff / super-admin
 *   TENANT: tenant
 *   VENDOR: vendor
 */
export const SR_PORTAL_ROLE = {
  PM: "pm",
  TENANT: "tenant",
  VENDOR: "vendor",
} as const;

export type SRPortalRole = (typeof SR_PORTAL_ROLE)[keyof typeof SR_PORTAL_ROLE];

const fmt = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

/**
 * Builds a timeline for a service/maintenance request.
 * Works for PM, tenant, and vendor views — the timeline structure is the same,
 * only the wording differs slightly by role.
 */
export function buildServiceRequestTimeline(
  r: MaintenanceRequest,
  role: SRPortalRole = SR_PORTAL_ROLE.PM
): TimelineItem[] {
  const items: TimelineItem[] = [];

  // Internal submission/receipt events are not relevant to vendors —
  // their story starts at assignment. These should also be excluded
  // server-side on vendor-facing endpoints (data minimization).
  if (role !== "vendor") {
    items.push({ date: fmt(r.createdAt), title: "Request Submitted", completed: true });

    if (r.status !== "pending") {
      items.push({
        date: fmt(r.updatedAt),
        title: role === "pm" ? "Request Opened" : "Request Received",
        completed: true,
      });
    }
  }

  if (r.assignedAt) {
    items.push({
      date: fmt(r.assignedAt),
      title: role === "vendor" ? "Assigned to You" : "Vendor Assigned",
      desc: r.vendorName ?? undefined,
      completed: true,
    });
  }

  if (r.workOrder) {
    items.push({
      date: fmt(r.workOrder.submittedAt),
      title: "Work Order Submitted",
      desc:
        role === SR_PORTAL_ROLE.PM && r.workOrder.estimatedCostInCents
          ? `Est. ${formatCurrency(r.workOrder.estimatedCostInCents)}`
          : undefined,
      completed: true,
    });
    if (r.workOrder.status === "approved") {
      items.push({
        date: fmt(r.workOrder.reviewedAt),
        title: "Work Order Approved",
        completed: true,
      });
    }
    if (r.workOrder.status === "rejected") {
      items.push({
        date: fmt(r.workOrder.reviewedAt),
        title: "Work Order Rejected",
        desc: r.workOrder.rejectionReason,
        completed: true,
      });
    }
  }

  if (["in_progress", "awaiting_invoice", "completed"].includes(r.status)) {
    const inProgressDate =
      r.workOrder?.status === "approved" && r.workOrder?.reviewedAt
        ? fmt(r.workOrder.reviewedAt)
        : fmt(r.assignedAt);
    items.push({
      date: inProgressDate,
      title: "Work In Progress",
      desc: r.assignedTechnician?.name ?? undefined,
      completed: true,
    });
  }

  if (["awaiting_invoice", "completed"].includes(r.status)) {
    items.push({
      date: fmt(r.updatedAt),
      title: "Work Done — Awaiting Invoice",
      completed: true,
    });
  }

  if (r.completedAt) {
    items.push({
      date: fmt(r.completedAt),
      title: role === "tenant" ? "Work Completed" : "Completed",
      completed: true,
    });
  }

  if (r.status === "cancelled") {
    items.push({
      date: fmt(r.updatedAt),
      title: role === "tenant" ? "Request Cancelled" : "Cancelled",
      completed: true,
    });
    return items;
  }

  // Future steps
  if (!["completed", "cancelled"].includes(r.status)) {
    if (!r.vendorId) {
      items.push({
        date: "—",
        title: "Awaiting Assignment",
        completed: false,
      });
    }
    if (!["in_progress", "awaiting_invoice", "completed"].includes(r.status)) {
      items.push({
        date: "—",
        title: role === "pm" ? "Awaiting Work Start" : "Work Scheduled",
        completed: false,
      });
    }
    items.push({ date: "—", title: "Completion", completed: false });
  }

  return items;
}
