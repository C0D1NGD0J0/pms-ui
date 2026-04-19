"use client";

import { useRouter } from "next/navigation";
import { useState, useMemo, use } from "react";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import type { TimelineItem } from "@components/Timeline";
import type { MediaItem } from "@components/ImageGallery";
import type { StatusBadgeProps } from "@components/Badge/StatusBadge";
import type {
  MRAvailabilityWindow,
  MaintenanceRequest,
  MRWorkOrderStatus,
  MRCategory,
  MRPriority,
  MRStatus,
  MRMedia,
} from "@interfaces/maintenanceRequest.interface";

import { useTenantServiceRequest } from "./useTenantServiceRequest";

const fmt = (d?: string | null) => formatDate(d, { displayFormat: "shortMonth" });

export interface NoteEntry {
  id: string;
  authorName: string;
  authorRole: "tenant" | "pm" | "vendor";
  content: string;
  createdAt: string;
}

export const STATUS_BADGE_MAP: Record<MRStatus, StatusBadgeProps["status"]> = {
  pending: "warning",
  open: "active",
  assigned: "pending",
  in_progress: "in-progress",
  completed: "completed",
  cancelled: "inactive",
};

export const STATUS_LABEL: Record<MRStatus, string> = {
  pending: "Pending",
  open: "Open",
  assigned: "Assigned",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const CATEGORY_LABEL: Record<MRCategory, string> = {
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

export const AVAILABILITY_LABEL: Record<MRAvailabilityWindow, string> = {
  morning: "Morning (8am–12pm)",
  afternoon: "Afternoon (12pm–5pm)",
  evening: "Evening (5pm–8pm)",
  all_day: "All Day",
  weekdays_only: "Weekdays Only",
  weekends_only: "Weekends Only",
};

export const PRIORITY_LABEL: Record<MRPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const ROLE_LABEL: Record<NoteEntry["authorRole"], string> = {
  tenant: "Tenant",
  pm: "Property Manager",
  vendor: "Vendor",
};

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

export { formatCurrency as centsToDisplay };

function buildTimeline(r: MaintenanceRequest): TimelineItem[] {
  const items: TimelineItem[] = [
    { date: fmt(r.createdAt), title: "Request Submitted", completed: true },
  ];
  if (r.status !== "pending") {
    items.push({
      date: fmt(r.updatedAt),
      title: "Request Received",
      completed: true,
    });
  }
  if (r.assignedAt) {
    items.push({
      date: fmt(r.assignedAt),
      title: "Vendor Assigned",
      desc: r.vendorName ?? undefined,
      completed: true,
    });
  }
  if (r.workOrder) {
    items.push({
      date: fmt(r.workOrder.submittedAt),
      title: "Work Order Submitted",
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
        completed: true,
      });
    }
  }
  if (["in_progress", "completed"].includes(r.status)) {
    items.push({ date: "—", title: "Work In Progress", completed: true });
  }
  if (r.completedAt) {
    items.push({
      date: fmt(r.completedAt),
      title: "Work Completed",
      completed: true,
    });
  }
  if (r.status === "cancelled") {
    items.push({
      date: fmt(r.updatedAt),
      title: "Request Cancelled",
      completed: true,
    });
    return items;
  }
  if (!["completed", "cancelled"].includes(r.status)) {
    if (!r.vendorId) {
      items.push({
        date: "—",
        title: "Awaiting Assignment",
        completed: false,
      });
    }
    if (!["in_progress", "completed"].includes(r.status)) {
      items.push({ date: "—", title: "Work Scheduled", completed: false });
    }
    items.push({ date: "—", title: "Completion", completed: false });
  }
  return items;
}

const VIDEO_EXT_RE = /\.(mp4|webm|mov|avi|mkv|ogv)(\?.*)?$/i;

function mrMediaToMediaItem(media: MRMedia[]): MediaItem[] {
  return media.map((m) => ({
    url: m.url,
    type: VIDEO_EXT_RE.test(m.url) ? ("video" as const) : ("image" as const),
    filename: m.filename ?? m.url.split("/").pop(),
    uploadedAt: m.uploadedAt,
  }));
}

const MOCK_NOTES: Record<string, NoteEntry[]> = {
  "MR-ABC123XY": [
    {
      id: "note-1",
      authorName: "Sarah Johnson",
      authorRole: "pm",
      content:
        "We've dispatched Joe's Plumbing. They will contact you to confirm the April 10th appointment window.",
      createdAt: "2026-03-22T10:00:00Z",
    },
    {
      id: "note-2",
      authorName: "Marcus Webb",
      authorRole: "tenant",
      content: "Thanks! I'll be available from 8am onward that day.",
      createdAt: "2026-03-22T11:30:00Z",
    },
    {
      id: "note-3",
      authorName: "Joe's Plumbing",
      authorRole: "vendor",
      content:
        "We'll arrive on April 10 between 9–10am. Please ensure the water shutoff valve under the sink is accessible.",
      createdAt: "2026-03-23T09:00:00Z",
    },
  ],
  "MR-MNO345EF": [
    {
      id: "note-4",
      authorName: "Sarah Johnson",
      authorRole: "pm",
      content:
        "Work is now complete. Please review the completion notes and let us know if anything needs follow-up.",
      createdAt: "2026-03-14T16:00:00Z",
    },
  ],
};

interface TenantServiceRequestDetailLogicParams {
  params: Promise<{ cuid: string; uid: string; mruid: string }>;
}

export function useTenantServiceRequestDetailLogic({
  params,
}: TenantServiceRequestDetailLogicParams) {
  const { cuid, uid, mruid } = use(params);
  const router = useRouter();
  const backUrl = `/tenants/${cuid}/${uid}/service-requests`;

  const { request, isLoading, cancelRequest } = useTenantServiceRequest(
    cuid,
    mruid
  );

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showWorkOrderModal, setShowWorkOrderModal] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  const [showViewNoteModal, setShowViewNoteModal] = useState(false);
  const [selectedNote, setSelectedNote] = useState<NoteEntry | null>(null);
  const [noteText, setNoteText] = useState("");
  const [notes, setNotes] = useState<NoteEntry[]>(
    () => MOCK_NOTES[mruid] ?? []
  );

  const mediaItems = useMemo<MediaItem[]>(
    () => mrMediaToMediaItem(request?.media ?? []),
    [request?.media]
  );

  const timeline = useMemo<TimelineItem[]>(
    () => (request ? buildTimeline(request) : []),
    [request]
  );

  const canCancel =
    request && ["pending", "open"].includes(request.status);

  const canEdit =
    request && ["pending", "open"].includes(request.status);

  const handleAddNote = () => {
    if (!noteText.trim()) return;
    const newNote: NoteEntry = {
      id: `n-${Date.now()}`,
      authorName: "Marcus Webb",
      authorRole: "tenant",
      content: noteText.trim(),
      createdAt: new Date().toISOString(),
    };
    setNotes((prev) => [...prev, newNote]);
    setNoteText("");
    setShowAddNoteModal(false);
  };

  const handleConfirmCancel = () => {
    cancelRequest({ reason: cancelReason });
    setShowCancelModal(false);
    setCancelReason("");
  };

  return {
    uid,
    mruid,
    backUrl,
    request,
    isLoading,
    mediaItems,
    timeline,
    canCancel,
    canEdit,
    notes,
    noteText,
    setNoteText,
    selectedNote,
    setSelectedNote,
    showCancelModal,
    setShowCancelModal,
    cancelReason,
    setCancelReason,
    showWorkOrderModal,
    setShowWorkOrderModal,
    showGalleryModal,
    setShowGalleryModal,
    showAddNoteModal,
    setShowAddNoteModal,
    showViewNoteModal,
    setShowViewNoteModal,
    handleAddNote,
    handleConfirmCancel,
    handleBack: () => router.push(backUrl),
    handleEditRequest: () =>
      router.push(`/tenants/${cuid}/${uid}/service-requests/${mruid}/edit`),
  };
}
