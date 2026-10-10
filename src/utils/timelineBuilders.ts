import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import type { TimelineItem } from "@components/Timeline";
import type { PaymentRecord } from "@interfaces/payment.interface";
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

/** Raw ms timestamp for sorting; null/undefined dates sort to the end. */
const ts = (d?: string | null): number =>
  d ? new Date(d).getTime() : Infinity;

type InternalItem = TimelineItem & { _ts: number };

/**
 * Sorts completed timeline items by date (oldest first), leaving items with
 * no date at the end of the completed group. Incomplete/future items are
 * kept in their original logical order after all completed items.
 */
function sortTimeline(items: InternalItem[]): TimelineItem[] {
  const completed = items.filter((i) => i.completed);
  const upcoming = items.filter((i) => !i.completed);
  completed.sort((a, b) => {
    if (a._ts === b._ts) return 0;
    return a._ts - b._ts;
  });
  return [...completed, ...upcoming].map(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ({ _ts, ...item }) => item
  );
}

/**
 * Builds a timeline for a service/maintenance request.
 * Works for PM, tenant, and vendor views — the timeline structure is the same,
 * only the wording differs slightly by role.
 *
 * Items are sorted chronologically by their source date. Future/pending
 * items are appended after all completed items in logical order.
 */
export function buildServiceRequestTimeline(
  r: MaintenanceRequest,
  role: SRPortalRole = SR_PORTAL_ROLE.PM
): TimelineItem[] {
  const items: InternalItem[] = [];

  // Internal submission/receipt events are not relevant to vendors —
  // their story starts at assignment. These should also be excluded
  // server-side on vendor-facing endpoints (data minimization).
  if (role !== "vendor") {
    items.push({
      date: fmt(r.createdAt),
      title: "Request Submitted",
      completed: true,
      _ts: ts(r.createdAt),
    });

    if (r.status !== "pending") {
      // No dedicated "openedAt" field — createdAt is the closest timestamp
      // (the pending→open transition happens immediately or near-immediately).
      // updatedAt is intentionally avoided here: it reflects the most recent
      // mutation on the record, not when the status changed to open.
      items.push({
        date: fmt(r.createdAt),
        title: role === "pm" ? "Request Opened" : "Request Received",
        completed: true,
        _ts: ts(r.createdAt),
      });
    }
  }

  if (r.assignedAt) {
    items.push({
      date: fmt(r.assignedAt),
      title: role === "vendor" ? "Assigned to You" : "Vendor Assigned",
      desc: r.vendorName ?? undefined,
      completed: true,
      _ts: ts(r.assignedAt),
    });
  }

  // Work order events are PM/staff and vendor views only.
  // Tenants see the outcome (Work In Progress / Completed) but not the
  // internal review process between vendor and property manager.
  if (r.workOrder && role !== SR_PORTAL_ROLE.TENANT) {
    items.push({
      date: fmt(r.workOrder.submittedAt),
      title: "Work Order Submitted",
      desc:
        role === SR_PORTAL_ROLE.PM && r.workOrder.estimatedCostInCents
          ? `Est. ${formatCurrency(r.workOrder.estimatedCostInCents)}`
          : undefined,
      completed: true,
      _ts: ts(r.workOrder.submittedAt),
    });
    if (r.workOrder.status === "approved") {
      items.push({
        date: fmt(r.workOrder.reviewedAt),
        title: "Work Order Approved",
        completed: true,
        _ts: ts(r.workOrder.reviewedAt),
      });
    }
    if (r.workOrder.status === "rejected") {
      items.push({
        date: fmt(r.workOrder.reviewedAt),
        title: "Work Order Rejected",
        desc: r.workOrder.rejectionReason,
        completed: true,
        _ts: ts(r.workOrder.reviewedAt),
      });
    }
  }

  if (["in_progress", "awaiting_invoice", "completed"].includes(r.status)) {
    const rawInProgressDate =
      r.workOrder?.status === "approved" && r.workOrder?.reviewedAt
        ? r.workOrder.reviewedAt
        : r.assignedAt;
    items.push({
      date: fmt(rawInProgressDate),
      title: "Work In Progress",
      desc: r.assignedTechnician?.name ?? undefined,
      completed: true,
      _ts: ts(rawInProgressDate),
    });
  }

  if (["awaiting_invoice", "completed"].includes(r.status)) {
    items.push({
      date: fmt(r.updatedAt),
      title: "Work Done — Awaiting Invoice",
      completed: true,
      _ts: ts(r.updatedAt),
    });
  }

  if (r.completedAt) {
    items.push({
      date: fmt(r.completedAt),
      title: role === "tenant" ? "Work Completed" : "Completed",
      completed: true,
      _ts: ts(r.completedAt),
    });
  }

  if (r.status === "cancelled") {
    items.push({
      date: fmt(r.updatedAt),
      title: role === "tenant" ? "Request Cancelled" : "Cancelled",
      completed: true,
      _ts: ts(r.updatedAt),
    });
    return sortTimeline(items);
  }

  // Future steps
  if (!["completed", "cancelled"].includes(r.status)) {
    if (!r.vendorId) {
      items.push({
        date: "—",
        title: "Awaiting Assignment",
        completed: false,
        _ts: Infinity,
      });
    }
    if (!["in_progress", "awaiting_invoice", "completed"].includes(r.status)) {
      items.push({
        date: "—",
        title: role === "pm" ? "Awaiting Work Start" : "Work Scheduled",
        completed: false,
        _ts: Infinity,
      });
    }
    items.push({
      date: "—",
      title: "Completion",
      completed: false,
      _ts: Infinity,
    });
  }

  return sortTimeline(items);
}

/**
 * Builds a timeline for a payment record from its existing date fields.
 * Sorted chronologically — all items are completed (historical).
 */
export function buildPaymentTimeline(p: PaymentRecord): TimelineItem[] {
  const items: InternalItem[] = [];

  items.push({
    date: fmt(p.createdAt),
    title: "Payment Created",
    completed: true,
    _ts: ts(p.createdAt),
  });

  if (p.chargedAt) {
    items.push({
      date: fmt(p.chargedAt),
      title: "Charge Submitted",
      completed: true,
      _ts: ts(p.chargedAt),
    });
  }

  if (p.overdueAt) {
    items.push({
      date: fmt(p.overdueAt),
      title: "Marked Overdue",
      completed: true,
      _ts: ts(p.overdueAt),
    });
  }

  if (p.failure?.lastFailedAt) {
    items.push({
      date: fmt(p.failure.lastFailedAt),
      title: "Payment Failed",
      desc: p.failure.reason || undefined,
      completed: true,
      _ts: ts(p.failure.lastFailedAt),
    });
  }

  if (p.paidAt) {
    items.push({
      date: fmt(p.paidAt),
      title: "Payment Received",
      completed: true,
      _ts: ts(p.paidAt),
    });
  }

  const refundedAt = p.refund?.refundedAt ?? p.refundedAt;
  if (refundedAt) {
    items.push({
      date: fmt(refundedAt),
      title: "Refund Processed",
      desc: p.refund?.reason || p.refundReason || undefined,
      completed: true,
      _ts: ts(refundedAt),
    });
  }

  if (p.cancelledAt) {
    items.push({
      date: fmt(p.cancelledAt),
      title: "Payment Cancelled",
      completed: true,
      _ts: ts(p.cancelledAt),
    });
  }

  // If still pending/overdue, show what's next
  if (["pending", "overdue", "processing"].includes(p.status)) {
    items.push({
      date: "—",
      title: "Awaiting Payment",
      completed: false,
      _ts: Infinity,
    });
  }

  return sortTimeline(items);
}
