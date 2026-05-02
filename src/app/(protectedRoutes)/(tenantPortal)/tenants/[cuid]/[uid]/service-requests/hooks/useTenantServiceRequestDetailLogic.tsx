"use client";

import { useRouter } from "next/navigation";
import { useState, useMemo, use } from "react";
import { formatCurrency } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import type { TimelineItem } from "@components/Timeline";
import type { MediaItem } from "@components/ImageGallery";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { buildServiceRequestTimeline } from "@utils/timelineBuilders";
import type {
  MaintenanceRequest,
  MRMedia,
} from "@interfaces/maintenanceRequest.interface";

import { useTenantServiceRequest } from "./useTenantServiceRequest";

export interface NoteEntry {
  id: string;
  authorName: string;
  authorRole: "tenant" | "pm" | "vendor";
  content: string;
  createdAt: string;
}

// Re-export maps from shared utils for consumers that import from this hook
export {
  MR_STATUS_BADGE_MAP as STATUS_BADGE_MAP,
  MR_STATUS_LABEL as STATUS_LABEL,
  MR_CATEGORY_LABEL as CATEGORY_LABEL,
  MR_AVAILABILITY_LABEL as AVAILABILITY_LABEL,
  MR_PRIORITY_LABEL as PRIORITY_LABEL,
  NOTE_ROLE_LABEL as ROLE_LABEL,
  WO_STATUS_BADGE,
  WO_STATUS_LABEL,
} from "@utils/statusMaps";

export { formatCurrency as centsToDisplay };

const buildTimeline = (r: MaintenanceRequest) =>
  buildServiceRequestTimeline(r, "tenant");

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
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const backUrl = `/tenants/${cuid}/${uid}/service-requests`;

  const { request, isLoading, cancelRequest } = useTenantServiceRequest(
    cuid,
    mruid
  );

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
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

  const canCancel = request && ["pending", "open"].includes(request.status);

  const canEdit = request && ["pending", "open"].includes(request.status);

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

  const feedbackMutation = useMutation({
    mutationFn: (payload: {
      status: "confirmed" | "disputed";
      rating?: number;
      comment?: string;
    }) => maintenanceService.submitTenantFeedback(cuid, mruid, payload),
    onSuccess: () => {
      setShowFeedbackModal(false);
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
      });
      openNotification(
        "success",
        "Feedback Submitted",
        "Thank you for your feedback."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Submission Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to submit feedback."
      );
    },
  });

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
    // Feedback
    showFeedbackModal,
    setShowFeedbackModal,
    submitFeedback: feedbackMutation.mutate,
    isSubmittingFeedback: feedbackMutation.isPending,
    handleBack: () => router.push(backUrl),
    handleEditRequest: () =>
      router.push(`/tenants/${cuid}/${uid}/service-requests/${mruid}/edit`),
  };
}
