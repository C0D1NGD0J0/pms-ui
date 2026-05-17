"use client";

import { useRouter } from "next/navigation";
import { useState, useMemo, use } from "react";
import type { MediaItem } from "@components/ImageGallery";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import type {
  CompleteMaintenancePayload,
  CancelMaintenancePayload,
  DeclineAssignmentPayload,
  AcceptAssignmentPayload,
  ReviewWorkOrderPayload,
  SubmitWorkOrderPayload,
  RejectInvoicePayload,
  SubmitInvoicePayload,
  AssignVendorPayload,
  MaintenanceRequest,
  MRMedia,
} from "@interfaces/maintenanceRequest.interface";

import { useMaintenanceRequest } from "../../hooks";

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

  const {
    request,
    isLoading,
    assignVendor,
    acceptAssignment,
    declineAssignment,
    submitWorkOrder,
    reviewWorkOrder,
    isReviewingWorkOrder,
    markWorkDone,
    finalizeCompletion,
    isFinalizingCompletion,
    submitInvoice,
    approveInvoice,
    rejectInvoice,
    cancelRequest,
    payVendor,
    isPayingVendor,
    acceptAISuggestion,
    dismissAISuggestion,
    isAcceptingAI,
    isDismissingAI,
    vendors,
  } = useMaintenanceRequest(cuid, mruid);

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showPayVendorModal, setShowPayVendorModal] = useState(false);
  const [showWorkOrderViewModal, setShowWorkOrderViewModal] = useState(false);
  const [showWorkOrderReviewModal, setShowWorkOrderReviewModal] = useState(false);
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);

  const mediaItems = useMemo<MediaItem[]>(
    () => mrMediaToMediaItem(request?.media ?? []),
    [request?.media]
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

  const handleReviewWorkOrder = (payload: ReviewWorkOrderPayload) => {
    reviewWorkOrder(payload);
    setShowWorkOrderReviewModal(false);
  };

  const isActive = request
    ? !["completed", "cancelled"].includes(request.status)
    : false;
  const canEdit = request
    ? ["pending", "open"].includes(request.status) &&
      permissions.isManagerOrAbove
    : false;
  const handleEditRequest = () =>
    router.push(`/service_requests/${cuid}/${mruid}/edit`);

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
    showPayVendorModal,
    showWorkOrderViewModal,
    showWorkOrderReviewModal,
    setShowAssignModal,
    setShowAcceptModal,
    setShowDeclineModal,
    setShowCompleteModal,
    setShowInvoiceModal,
    setShowCancelModal,
    setShowRejectModal,
    setShowPayVendorModal,
    setShowWorkOrderViewModal,
    setShowWorkOrderReviewModal,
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
    handleReviewWorkOrder,
    handlePayVendor,
    isPayingVendor,
    isFinalizingCompletion,
    approveInvoice,
    reviewWorkOrder,
    isReviewingWorkOrder,
    submitWorkOrder,
    acceptAISuggestion: () => {
      acceptAISuggestion();
    },
    dismissAISuggestion: () => {
      dismissAISuggestion();
    },
    isAcceptingAI,
    isDismissingAI,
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
  ReviewWorkOrderPayload,
  SubmitWorkOrderPayload,
};
