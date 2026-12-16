"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantSRDetailView } from "./view";
import { useTenantServiceRequestDetailLogic } from "../hooks";

interface TenantSRDetailPageProps {
  params: Promise<{ cuid: string; uid: string; mruid: string }>;
}

function TenantSRDetailPage({ params }: TenantSRDetailPageProps) {
  const logic = useTenantServiceRequestDetailLogic({ params });

  return (
    <TenantSRDetailView
      backUrl={logic.backUrl}
      request={logic.request}
      isLoading={logic.isLoading}
      mediaItems={logic.mediaItems}
      timeline={logic.timeline}
      canCancel={logic.canCancel}
      canEdit={logic.canEdit}
      handleEditRequest={logic.handleEditRequest}
      notes={logic.notes}
      selectedNote={logic.selectedNote}
      setSelectedNote={logic.setSelectedNote}
      showCancelModal={logic.showCancelModal}
      setShowCancelModal={logic.setShowCancelModal}
      showWorkOrderModal={logic.showWorkOrderModal}
      setShowWorkOrderModal={logic.setShowWorkOrderModal}
      showAddNoteModal={logic.showAddNoteModal}
      setShowAddNoteModal={logic.setShowAddNoteModal}
      showViewNoteModal={logic.showViewNoteModal}
      setShowViewNoteModal={logic.setShowViewNoteModal}
      handleAddNote={logic.handleAddNote}
      handleConfirmCancel={logic.handleConfirmCancel}
      isCancelling={logic.isCancelling}
      showFeedbackModal={logic.showFeedbackModal}
      setShowFeedbackModal={logic.setShowFeedbackModal}
      submitFeedback={logic.submitFeedback}
      isSubmittingFeedback={logic.isSubmittingFeedback}
      handleBack={logic.handleBack}
      showPayNow={logic.showPayNow}
      linkedPayment={logic.linkedPayment}
      paymentMethod={logic.paymentMethod}
      confirmPayment={logic.confirmPayment}
      setConfirmPayment={logic.setConfirmPayment}
      isPayingCharge={logic.isPayingCharge}
      isRedirecting={logic.isRedirecting}
      handlePayNow={logic.handlePayNow}
      handleConfirmPay={logic.handleConfirmPay}
      handlePayWithCard={logic.handlePayWithCard}
    />
  );
}

export default withTenantAccess(TenantSRDetailPage, {
  feature: "maintenanceRequestService",
  allowOwner: true,
});
