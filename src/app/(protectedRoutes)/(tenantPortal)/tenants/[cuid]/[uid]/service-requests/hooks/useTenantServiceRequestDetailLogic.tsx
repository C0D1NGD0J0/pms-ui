"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useAuth } from "@store/auth.store";
import { getApiErrorMessage } from "@utils/helpers";
import { formatCurrency } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import type { TimelineItem } from "@components/Timeline";
import { useEffect, useState, useMemo, use } from "react";
import type { MediaItem } from "@components/ImageGallery";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { useSearchParams, useRouter } from "next/navigation";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  useConfirmCardReturn,
  CARD_RETURN_PARAMS,
} from "@hooks/useCardPayment";
import {
  buildServiceRequestTimeline,
  SR_PORTAL_ROLE,
} from "@utils/timelineBuilders";
import {
  pendingMediaToMediaItems,
  usePendingMedia,
} from "@hooks/useOptimisticMedia";
import { getRequestMediaKey } from "@app/(protectedRoutes)/service_requests/[cuid]/utils/maintenanceMedia";
import type {
  CancelMaintenancePayload,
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
  buildServiceRequestTimeline(r, SR_PORTAL_ROLE.TENANT);

const VIDEO_EXT_RE = /\.(mp4|webm|mov|avi|mkv|ogv)(\?.*)?$/i;

function mrMediaToMediaItem(media: MRMedia[]): MediaItem[] {
  return media.map((m) => ({
    url: m.url,
    type: VIDEO_EXT_RE.test(m.url) ? ("video" as const) : ("image" as const),
    filename: m.filename ?? m.url.split("/").pop(),
    uploadedAt: m.uploadedAt,
  }));
}

interface TenantServiceRequestDetailLogicParams {
  params: Promise<{ cuid: string; uid: string; mruid: string }>;
}

export function useTenantServiceRequestDetailLogic({
  params,
}: TenantServiceRequestDetailLogicParams) {
  const { cuid, uid, mruid } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { user } = useAuth();
  const backUrl = `/tenants/${cuid}/${uid}/service-requests`;

  const { confirmCardReturn } = useConfirmCardReturn(cuid);

  // Handle the redirect back from a card checkout. A Paystack return carries a
  // `reference` (and the charge's pytuid) and is confirmed right away.
  useEffect(() => {
    const paymentSuccess = searchParams.get("payment_success");
    const reference = searchParams.get("reference");
    const returnedPytuid = searchParams.get("pytuid");

    if (reference && returnedPytuid) {
      confirmCardReturn(returnedPytuid, reference);
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
      });
      const clean = new URLSearchParams(searchParams.toString());
      CARD_RETURN_PARAMS.forEach((param) => clean.delete(param));
      const qs = clean.toString();
      router.replace(
        `/tenants/${cuid}/${uid}/service-requests/${mruid}${qs ? `?${qs}` : ""}`,
        { scroll: false }
      );
    } else if (paymentSuccess === "true") {
      openNotification(
        "success",
        "Payment submitted",
        "Your payment is being processed. The status will update shortly."
      );
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
      });
      const clean = new URLSearchParams(searchParams.toString());
      CARD_RETURN_PARAMS.forEach((param) => clean.delete(param));
      const qs = clean.toString();
      router.replace(
        `/tenants/${cuid}/${uid}/service-requests/${mruid}${qs ? `?${qs}` : ""}`,
        { scroll: false }
      );
    }
  }, []);

  const {
    request,
    isLoading,
    cancelRequest,
    isCancelling,
    linkedPayment,
    paymentMethod,
    confirmPayment,
    setConfirmPayment,
    isPayingCharge,
    isRedirecting,
    handlePayNow,
    handleConfirmPay,
    handlePayWithCard,
    showPayNow,
  } = useTenantServiceRequest(cuid, mruid, uid);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showWorkOrderModal, setShowWorkOrderModal] = useState(false);
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  const [showViewNoteModal, setShowViewNoteModal] = useState(false);
  const [selectedNote, setSelectedNote] = useState<NoteEntry | null>(null);
  const [notes, setNotes] = useState<NoteEntry[]>([]);

  // Files from the edit page that are still being saved show with their upload status
  const pendingMedia = usePendingMedia(getRequestMediaKey(cuid, mruid));
  const mediaItems = useMemo<MediaItem[]>(
    () => [
      ...mrMediaToMediaItem(request?.media ?? []),
      ...pendingMediaToMediaItems(pendingMedia),
    ],
    [request?.media, pendingMedia]
  );

  const timeline = useMemo<TimelineItem[]>(
    () => (request ? buildTimeline(request) : []),
    [request]
  );

  const canCancel = request && ["pending", "open"].includes(request.status);

  const canEdit = request && ["pending", "open"].includes(request.status);

  const handleAddNote = (text: string) => {
    const newNote: NoteEntry = {
      id: `n-${Date.now()}`,
      authorName: user?.displayName ?? "Tenant",
      authorRole: "tenant",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setNotes((prev) => [...prev, newNote]);
    setShowAddNoteModal(false);
  };

  const handleConfirmCancel = (payload: CancelMaintenancePayload) => {
    cancelRequest(payload);
    setShowCancelModal(false);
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
        getApiErrorMessage(error, "Failed to submit feedback.")
      );
    },
  });

  useTour(TourId.TENANT_SR_DETAIL, { waitForSelector: ".page-header" });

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
    selectedNote,
    setSelectedNote,
    showCancelModal,
    setShowCancelModal,
    showWorkOrderModal,
    setShowWorkOrderModal,
    showAddNoteModal,
    setShowAddNoteModal,
    showViewNoteModal,
    setShowViewNoteModal,
    handleAddNote,
    handleConfirmCancel,
    isCancelling,
    // Feedback
    showFeedbackModal,
    setShowFeedbackModal,
    submitFeedback: feedbackMutation.mutate,
    isSubmittingFeedback: feedbackMutation.isPending,
    handleBack: () => router.push(backUrl),
    handleEditRequest: () =>
      router.push(`/tenants/${cuid}/${uid}/service-requests/${mruid}/edit`),
    // Payment
    linkedPayment,
    paymentMethod,
    confirmPayment,
    setConfirmPayment,
    isPayingCharge,
    isRedirecting,
    handlePayNow,
    handleConfirmPay,
    handlePayWithCard,
    showPayNow,
  };
}
