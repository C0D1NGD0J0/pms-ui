"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useRouter } from "next/navigation";
import { useState, useMemo, use } from "react";
import type { MediaItem } from "@components/ImageGallery";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  pendingMediaToMediaItems,
  usePendingMedia,
} from "@hooks/useOptimisticMedia";
import type {
  CompleteMaintenancePayload,
  CancelMaintenancePayload,
  DeclineAssignmentPayload,
  AcceptAssignmentPayload,
  SubmitWorkOrderPayload,
  RejectInvoicePayload,
  SubmitInvoicePayload,
  AssignVendorPayload,
  MaintenanceRequest,
  MRMedia,
} from "@interfaces/maintenanceRequest.interface";

import { useMaintenanceRequest } from "../../hooks";
import { getRequestMediaKey } from "../../utils/maintenanceMedia";

const VIDEO_EXT_RE = /\.(mp4|webm|mov|avi|mkv|ogv)(\?.*)?$/i;

function isVideoUrl(url: string): boolean {
  return VIDEO_EXT_RE.test(url);
}

function mrMediaToMediaItem(media: MRMedia[]): MediaItem[] {
  return media.map((m) => ({
    url: m.url,
    type: isVideoUrl(m.url) ? ("video" as const) : ("image" as const),
    filename: m.filename ?? m.url.split("/").pop(),
    uploadedAt: m.uploadedAt,
  }));
}

interface ServiceRequestDetailLogicParams {
  params: Promise<{ cuid: string; mruid: string }>;
}

export function useServiceRequestDetailLogic({
  params,
}: ServiceRequestDetailLogicParams) {
  const { cuid, mruid } = use(params);
  const router = useRouter();
  const permissions = useUnifiedPermissions();

  const [showAssignModal, setShowAssignModal] = useState(false);

  const {
    request,
    isLoading,
    assignVendor,
    isAssigningVendor,
    acceptAssignment,
    isAcceptingAssignment,
    declineAssignment,
    isDecliningAssignment,
    submitWorkOrder,
    isSubmittingWorkOrder,
    reviewWorkOrder,
    isReviewingWorkOrder,
    markWorkDone,
    isMarkingWorkDone,
    finalizeCompletion,
    isFinalizingCompletion,
    submitInvoice,
    isSubmittingInvoice,
    approveInvoice,
    isApprovingInvoice,
    rejectInvoice,
    isRejectingInvoice,
    cancelRequest,
    isCancellingRequest,
    payVendor,
    isPayingVendor,
    acceptAISuggestion,
    dismissAISuggestion,
    isAcceptingAI,
    isDismissingAI,
    vendors,
  } = useMaintenanceRequest(cuid, mruid, { assignModalOpen: showAssignModal });
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showPayVendorModal, setShowPayVendorModal] = useState(false);
  const [showWorkOrderViewModal, setShowWorkOrderViewModal] = useState(false);
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);

  // Files from the edit page that are still being saved show with their upload status
  const pendingMedia = usePendingMedia(getRequestMediaKey(cuid, mruid));
  const mediaItems = useMemo<MediaItem[]>(
    () => [
      ...mrMediaToMediaItem(request?.media ?? []),
      ...pendingMediaToMediaItems(pendingMedia),
    ],
    [request?.media, pendingMedia]
  );

  const handleBack = () => router.push(`/service_requests/${cuid}`);

  const handleAssignVendor = (payload: AssignVendorPayload) => {
    assignVendor(payload);
    setShowAssignModal(false);
  };

  const handleMarkWorkDone = (payload: CompleteMaintenancePayload) => {
    markWorkDone(payload);
    setShowCompleteModal(false);
  };

  const handleFinalizeCompletion = () => {
    setShowFinalizeModal(true);
  };

  const handleConfirmFinalize = () => {
    finalizeCompletion();
    setShowFinalizeModal(false);
  };

  const handleSubmitInvoice = (payload: SubmitInvoicePayload) => {
    submitInvoice(payload);
    setShowInvoiceModal(false);
  };

  const handleCancelRequest = (payload: CancelMaintenancePayload) => {
    cancelRequest(payload);
    setShowCancelModal(false);
  };

  const handleRejectInvoice = (payload: RejectInvoicePayload) => {
    rejectInvoice(payload);
    setShowRejectModal(false);
  };

  const handlePayVendor = async () => {
    await payVendor();
    setShowPayVendorModal(false);
  };

  const handleDeclineAssignment = (payload: DeclineAssignmentPayload) => {
    declineAssignment(payload);
    setShowDeclineModal(false);
  };

  const handleAcceptAssignment = (payload: AcceptAssignmentPayload) => {
    acceptAssignment(payload);
    setShowAcceptModal(false);
  };

  const isActionPending =
    isAssigningVendor ||
    isAcceptingAssignment ||
    isDecliningAssignment ||
    isSubmittingWorkOrder ||
    isReviewingWorkOrder ||
    isMarkingWorkDone ||
    isFinalizingCompletion ||
    isSubmittingInvoice ||
    isApprovingInvoice ||
    isRejectingInvoice ||
    isCancellingRequest ||
    isPayingVendor;

  const isActive = request
    ? !["completed", "cancelled"].includes(request.status)
    : false;
  const canEdit = request
    ? ["pending", "open"].includes(request.status) &&
      permissions.isManagerOrAbove
    : false;
  const handleEditRequest = () =>
    router.push(`/service_requests/${cuid}/${mruid}/edit`);

  useTour(TourId.SR_DETAIL, { waitForSelector: ".page-header" });

  return {
    cuid,
    mruid,
    request,
    isLoading,
    permissions,
    vendors,
    mediaItems,
    isActive,
    canEdit,
    handleEditRequest,
    showAssignModal,
    showAcceptModal,
    showDeclineModal,
    showCompleteModal,
    showInvoiceModal,
    showCancelModal,
    showRejectModal,
    showApproveModal,
    showPayVendorModal,
    showWorkOrderViewModal,
    setShowAssignModal,
    setShowAcceptModal,
    setShowDeclineModal,
    setShowCompleteModal,
    setShowInvoiceModal,
    setShowCancelModal,
    setShowRejectModal,
    setShowApproveModal,
    setShowPayVendorModal,
    setShowWorkOrderViewModal,
    showFinalizeModal,
    setShowFinalizeModal,
    handleBack,
    handleAssignVendor,
    handleMarkWorkDone,
    handleFinalizeCompletion,
    handleConfirmFinalize,
    handleSubmitInvoice,
    handleCancelRequest,
    handleRejectInvoice,
    handleDeclineAssignment,
    handleAcceptAssignment,
    handlePayVendor,
    isPayingVendor,
    isFinalizingCompletion,
    approveInvoice,
    reviewWorkOrder,
    isReviewingWorkOrder,
    submitWorkOrder,
    isSubmittingWorkOrder,
    acceptAISuggestion: () => {
      acceptAISuggestion();
    },
    dismissAISuggestion: () => {
      dismissAISuggestion();
    },
    isAcceptingAI,
    isDismissingAI,
    isApprovingInvoice,
    isActionPending,
  };
}

export type {
  MaintenanceRequest,
  AssignVendorPayload,
  CompleteMaintenancePayload,
  SubmitInvoicePayload,
  CancelMaintenancePayload,
  RejectInvoicePayload,
  DeclineAssignmentPayload,
  AcceptAssignmentPayload,
  SubmitWorkOrderPayload,
};
