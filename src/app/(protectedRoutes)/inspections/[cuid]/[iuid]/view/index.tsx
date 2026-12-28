"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { formatDate } from "@utils/dateFormatter";
import { PageHeader } from "@components/PageElements";
import { centsToDollars } from "@utils/currencyMapper";
import { SidebarLayout } from "@components/SidebarLayout";
import { useFeatureAccess } from "@hooks/useFeatureAccess";
import { TimelineItem } from "@components/Timeline/Timeline";
import { CollapsibleSection } from "@components/CollapsibleSection";
import {
  InspectionStatus,
  ConditionRating,
  IInspectionRoom,
  IInspection,
} from "@interfaces/inspection.interface";
import {
  CustomDropdown,
  RichTextArea,
  ModalContent,
  ModalHeader,
  ModalFooter,
  FormField,
  FormLabel,
  FormInput,
  Button,
  Modal,
} from "@components/FormElements";
import {
  getOverallConditionLabel,
  CONDITION_RATING_OPTIONS,
  INSPECTION_TYPE_LABELS,
  InspectionOverviewBar,
  InspectionInfoSidebar,
  InspectionNotesPanel,
  getPropertyTitle,
  AIAnalysisPanel,
  RoomListSidebar,
  RoomDetailCard,
  getTenantName,
  getUnitNumber,
} from "@components/Inspection";

import { useInspectionReviewForm } from "../hooks/forms";

interface InspectionDetailViewProps {
  cuid: string;
  iuid: string;
  inspection: IInspection;
  activeRoom: IInspectionRoom;
  activeRoomIndex: number;
  roomsCount: number;
  itemsRated: number;
  timelineItems: TimelineItem[];
  canEdit: boolean;
  canCancel: boolean;
  canReview: boolean;
  canApprove: boolean;
  canReject: boolean;
  isPendingTenantResponse: boolean;
  canGenerateReport: boolean;
  canRunAIAnalysis: boolean;
  hasReport: boolean;
  isGeneratingReport: boolean;
  isRunningAIAnalysis: boolean;
  handleRunAIAnalysis: () => void;
  handleBack: () => void;
  handleEdit: () => void;
  handleCancel: () => void;
  isCancelling: boolean;
  handleSelectRoom: (index: number) => void;
  handlePrev: () => void;
  handleNext: () => void;
  handleGenerateReport: () => void;
  handleAddNote: (note: string) => void;
  isAddingNote: boolean;
  ExternalLinkModal: React.ReactNode;
}

export function InspectionDetailView({
  cuid,
  iuid,
  inspection,
  activeRoom,
  activeRoomIndex,
  roomsCount,
  itemsRated,
  timelineItems,
  canEdit,
  canCancel,
  canReview,
  canApprove,
  canReject,
  isPendingTenantResponse,
  canGenerateReport,
  canRunAIAnalysis,
  hasReport,
  isGeneratingReport,
  isRunningAIAnalysis,
  handleRunAIAnalysis,
  handleBack,
  handleEdit,
  handleCancel,
  isCancelling,
  handleSelectRoom,
  handlePrev,
  handleNext,
  handleGenerateReport,
  handleAddNote,
  isAddingNote,
  ExternalLinkModal,
}: InspectionDetailViewProps) {
  const typeLabel = INSPECTION_TYPE_LABELS[inspection.type] || inspection.type;
  const overallConditionLabel = getOverallConditionLabel(
    inspection.overallCondition
  );
  const subtitle = `${typeLabel} \u00B7 ${getPropertyTitle(inspection)}, Unit ${getUnitNumber(inspection)}`;

  const photosCount = inspection.rooms.reduce(
    (sum, r) => sum + (r.media?.length || 0),
    0
  );

  // Tenant-assigned inspections in draft state — PM sees progress only
  const isTenantDraft =
    !!inspection.tenantId &&
    (inspection.status === InspectionStatus.SCHEDULED ||
      inspection.status === InspectionStatus.IN_PROGRESS);

  const completedRooms = isTenantDraft
    ? inspection.rooms.filter(
        (r) =>
          r.condition !== ConditionRating.NA ||
          r.items.some((i) => i.condition !== ConditionRating.NA)
      ).length
    : 0;

  const aiAnalysisAccess = useFeatureAccess("aiInspectionAnalysis");
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const {
    reviewForm,
    refundInput,
    refundError,
    isReviewing,
    handleReviewSubmit,
    approveRefundInput,
    approveRefundError,
    isApproving,
    handleApproveSubmit,
    rejectForm,
    isRejecting,
    handleRejectSubmit,
    hasRefund,
    depositMaxCents,
  } = useInspectionReviewForm(cuid, inspection);

  const isActionPending =
    isReviewing ||
    isApproving ||
    isRejecting ||
    isCancelling ||
    isGeneratingReport ||
    isRunningAIAnalysis;

  const onApproveClick = () => {
    if (hasRefund) {
      setShowApproveModal(true);
    } else {
      handleApproveSubmit();
    }
  };

  const headerActions = (
    <div className="flex-row gap-xs">
      {canRunAIAnalysis && aiAnalysisAccess.visible && (
        <Button
          label={isRunningAIAnalysis ? "Analyzing..." : "AI Analysis"}
          className="btn btn-outline"
          icon={
            <Icon name={aiAnalysisAccess.locked ? "bx-lock-alt" : "bx-brain"} />
          }
          iconPosition={aiAnalysisAccess.locked ? "right" : "left"}
          onClick={
            aiAnalysisAccess.locked
              ? aiAnalysisAccess.promptUpgrade
              : handleRunAIAnalysis
          }
          disabled={isActionPending}
        />
      )}
      {canGenerateReport && (
        <Button
          label={hasReport ? "Download Report" : "Generate Report"}
          className="btn btn-outline"
          icon={<Icon name={hasReport ? "bx-download" : "bx-file"} />}
          onClick={handleGenerateReport}
          disabled={isActionPending}
          loading={isGeneratingReport}
          loadingText="Generating..."
        />
      )}
      {canEdit && (
        <Button
          label="Edit"
          className="btn btn-primary"
          icon={<Icon name="bx-edit" />}
          onClick={handleEdit}
          disabled={isActionPending}
        />
      )}
      {canCancel && (
        <Button
          label="Cancel"
          className="btn btn-danger"
          icon={<Icon name="bx-x-circle" />}
          onClick={() => setShowCancelModal(true)}
          disabled={isActionPending}
          loading={isCancelling}
          loadingText="Cancelling..."
        />
      )}
      {canReject && (
        <Button
          label="Reject"
          className="btn btn-outline"
          icon={<Icon name="bx-x-circle" />}
          onClick={() => setShowRejectModal(true)}
          disabled={isActionPending}
        />
      )}
      {canReview && (
        <Button
          label={
            inspection.status === InspectionStatus.DISPUTED
              ? "Re-Review"
              : "Complete Review"
          }
          className="btn btn-primary"
          icon={<Icon name="bx-check-double" />}
          onClick={() => setShowReviewModal(true)}
          disabled={isActionPending}
        />
      )}
      {canApprove && (
        <Button
          label="Approve"
          className="btn btn-primary"
          icon={<Icon name="bx-check-circle" />}
          onClick={onApproveClick}
          disabled={isActionPending}
          loading={isApproving && !showApproveModal}
          loadingText="Approving..."
        />
      )}
      <Button
        label="Back"
        className="btn btn-outline"
        icon={<Icon name="bx-arrow-back" />}
        onClick={handleBack}
      />
    </div>
  );

  return (
    <div className="page-container">
      <div className="page inspection-detail">
        <PageHeader
          title={`Inspection #INS-${iuid}`}
          subtitle={subtitle}
          headerBtn={headerActions}
          breadcrumbItems={[
            { title: "Dashboard", href: "/dashboard" },
            { title: "Inspections", href: `/inspections/${cuid}` },
            { title: `#INS-${iuid}` },
          ]}
        />

        {inspection.status === InspectionStatus.CANCELLED && (
          <Banner
            type="error"
            icon="bx-x-circle"
            title="Inspection Cancelled"
            description="This inspection has been cancelled and is no longer active."
          />
        )}

        {isPendingTenantResponse && (
          <Banner
            type="info"
            icon="bx-time-five"
            title="Awaiting Tenant Response"
            description="Your review has been submitted. The tenant will be notified to acknowledge or dispute the findings."
          />
        )}

        <InspectionOverviewBar
          roomsCount={roomsCount}
          itemsRated={itemsRated}
          overallConditionLabel={overallConditionLabel}
          photosCount={photosCount}
        />

        <SidebarLayout
          stackBelow="md"
          sidebar={
            <div className="inspection-detail-layout__sidebar">
              <InspectionInfoSidebar
                inspection={inspection}
                timelineItems={timelineItems}
              />
            </div>
          }
        >
          <div className="inspection-detail-layout__main">
            {isTenantDraft ? (
              <div className="inspection-draft-summary">
                <div className="inspection-draft-summary__icon">
                  <Icon name="bx-time-five" />
                </div>
                <h3 className="inspection-draft-summary__title">
                  Tenant Inspection In Progress
                </h3>
                <p className="inspection-draft-summary__message">
                  {getTenantName(inspection)} is completing this inspection.
                  Full room details will be available once submitted.
                </p>
                <div className="inspection-draft-summary__progress">
                  <span className="inspection-draft-summary__stat">
                    <Icon name="bx-check-circle" />
                    {completedRooms} / {inspection.rooms.length} rooms started
                  </span>
                  <span className="inspection-draft-summary__stat">
                    <Icon name="bx-camera" />
                    {photosCount} photos uploaded
                  </span>
                  <span className="inspection-draft-summary__stat">
                    <Icon name="bx-note" />
                    {inspection.notes?.length || 0} notes
                  </span>
                </div>
              </div>
            ) : (
              <div className="inspection-room-layout">
                <RoomListSidebar
                  rooms={inspection.rooms}
                  activeIndex={activeRoomIndex}
                  onSelect={handleSelectRoom}
                  readOnly
                />
                <RoomDetailCard
                  room={activeRoom}
                  index={activeRoomIndex}
                  total={inspection.rooms.length}
                  readOnly
                  onPrev={handlePrev}
                  onNext={handleNext}
                />
              </div>
            )}

            {!isTenantDraft && (
              <>
                {inspection.aiAnalysis && (
                  <CollapsibleSection
                    title="AI Analysis"
                    icon="bx-brain"
                    variant="ai"
                    badge={`${inspection.aiAnalysis.riskFlags.length} flags`}
                    defaultOpen={false}
                  >
                    <AIAnalysisPanel aiAnalysis={inspection.aiAnalysis} />
                  </CollapsibleSection>
                )}

                {inspection.status === InspectionStatus.DISPUTED &&
                  inspection.disputeNotes && (
                    <div className="inspection-dispute-card">
                      <div className="inspection-dispute-card__header">
                        <Icon
                          name="bx-error-circle"
                          className="inspection-dispute-card__icon"
                        />
                        <h4 className="inspection-dispute-card__title">
                          Tenant Dispute
                        </h4>
                        <span className="inspection-dispute-card__date">
                          {formatDate(inspection.updatedAt, {
                            displayFormat: "shortMonth",
                          })}
                        </span>
                      </div>
                      <div className="inspection-dispute-card__body">
                        <span className="inspection-dispute-card__author">
                          <Icon name="bx-user" />
                          {getTenantName(inspection)}
                        </span>
                        <p className="inspection-dispute-card__text">
                          {inspection.disputeNotes.text}
                        </p>
                      </div>
                    </div>
                  )}

                <CollapsibleSection
                  title="Notes"
                  icon="bx-message-detail"
                  variant="internal"
                  badge={
                    (inspection.notes?.length ?? 0) > 0
                      ? `${inspection.notes!.length}`
                      : undefined
                  }
                  defaultOpen={(inspection.notes?.length ?? 0) > 0}
                >
                  <div className="inspection-notes-inline">
                    <InspectionNotesPanel
                      notes={inspection.notes || []}
                      onAddNote={handleAddNote}
                      isSubmitting={isAddingNote}
                    />
                  </div>
                </CollapsibleSection>
              </>
            )}
          </div>
        </SidebarLayout>

        <Modal
          isOpen={showApproveModal}
          onClose={() => setShowApproveModal(false)}
          size="small"
          destroyOnHidden
        >
          <ModalHeader
            title="Approve Inspection"
            onClose={() => setShowApproveModal(false)}
          />
          <ModalContent>
            <p style={{ marginBottom: "1.5rem", lineHeight: 1.7 }}>
              Are you sure you want to approve this inspection? This will
              finalize the condition report.
            </p>

            {hasRefund && (
              <FormField>
                <FormLabel
                  htmlFor="approve-refund"
                  label="Security Deposit Refund Amount"
                  required
                />
                <FormInput
                  id="approve-refund"
                  name="refundAmount"
                  type="text"
                  value={approveRefundInput.displayValue}
                  onChange={approveRefundInput.handleChange}
                  onFocus={approveRefundInput.handleFocus}
                  onBlur={approveRefundInput.handleBlur}
                  placeholder="0.00"
                  hasError={!!approveRefundError}
                />
                {approveRefundError && (
                  <span className="inspection-refund-error">
                    {approveRefundError}
                  </span>
                )}
                <span className="inspection-refund-original">
                  Original deposit: {centsToDollars(depositMaxCents)}
                </span>
              </FormField>
            )}
          </ModalContent>
          <ModalFooter>
            <Button
              label="Cancel"
              className="btn btn-outline"
              onClick={() => setShowApproveModal(false)}
              disabled={isApproving}
            />
            <Button
              label={isApproving ? "Approving..." : "Approve & Refund"}
              className="btn btn-primary"
              icon={<Icon name="bx-check-circle" />}
              disabled={isApproving || !!approveRefundError}
              onClick={() =>
                handleApproveSubmit(() => setShowApproveModal(false))
              }
            />
          </ModalFooter>
        </Modal>

        <Modal
          isOpen={showRejectModal}
          onClose={() => setShowRejectModal(false)}
          size="small"
          destroyOnHidden
        >
          <ModalHeader
            title="Reject Inspection"
            onClose={() => setShowRejectModal(false)}
          />
          <ModalContent>
            <p style={{ marginBottom: "1.5rem", lineHeight: 1.7 }}>
              Please provide a reason for rejecting this inspection. The
              inspector and tenant will be notified, and the inspector can
              revise and resubmit.
            </p>
            <FormField
              error={{
                msg: rejectForm.errors.reason as string,
                touched: rejectForm.isTouched("reason"),
              }}
            >
              <FormLabel
                htmlFor="reject-reason"
                label="Reason for rejection"
                required
              />
              <RichTextArea
                id="reject-reason"
                name="reason"
                value={rejectForm.values.reason}
                onChange={(e) =>
                  rejectForm.setFieldValue("reason", e.target.value)
                }
                onBlur={() => rejectForm.validateField("reason")}
                placeholder="Describe what needs to be corrected..."
                rows={4}
              />
            </FormField>
          </ModalContent>
          <ModalFooter>
            <Button
              label="Cancel"
              className="btn btn-outline"
              onClick={() => {
                setShowRejectModal(false);
                rejectForm.reset();
              }}
              disabled={isRejecting}
            />
            <Button
              label={isRejecting ? "Rejecting..." : "Reject Inspection"}
              className="btn btn-danger"
              icon={<Icon name="bx-x-circle" />}
              disabled={isRejecting}
              onClick={() =>
                handleRejectSubmit(() => {
                  setShowRejectModal(false);
                  rejectForm.reset();
                })
              }
            />
          </ModalFooter>
        </Modal>

        <Modal
          isOpen={showCancelModal}
          onClose={() => setShowCancelModal(false)}
          size="small"
          destroyOnHidden
        >
          <ModalHeader
            title="Cancel Inspection"
            onClose={() => setShowCancelModal(false)}
          />
          <ModalContent>
            <div className="inspection-cancel-confirm">
              <Icon
                name="bx-error-circle"
                className="inspection-cancel-confirm__icon"
              />
              <p>
                Are you sure you want to cancel this inspection? This action
                cannot be undone.
              </p>
              {inspection.tenantId && (
                <p className="inspection-cancel-confirm__notice">
                  <Icon name="bx-bell" />
                  The tenant will be notified via email and in-app notification.
                </p>
              )}
            </div>
          </ModalContent>
          <ModalFooter>
            <Button
              label="Keep Inspection"
              className="btn btn-outline"
              onClick={() => setShowCancelModal(false)}
            />
            <Button
              label="Cancel Inspection"
              className="btn btn-danger"
              icon={<Icon name="bx-x-circle" />}
              onClick={() => {
                setShowCancelModal(false);
                handleCancel();
              }}
            />
          </ModalFooter>
        </Modal>

        <Modal
          isOpen={showReviewModal}
          onClose={() => setShowReviewModal(false)}
          size="medium"
          destroyOnHidden
        >
          <ModalHeader
            title={
              inspection.status === InspectionStatus.DISPUTED
                ? "Re-Review Inspection"
                : "Complete Inspection Review"
            }
            onClose={() => setShowReviewModal(false)}
          />
          <ModalContent>
            {inspection.aiAnalysis?.overallSummary && (
              <div className="inspection-ai-summary">
                <FormLabel
                  htmlFor="ai-summary-ref"
                  label="AI Analysis Summary"
                />
                <p className="inspection-ai-summary__text">
                  {inspection.aiAnalysis.overallSummary}
                </p>
              </div>
            )}

            <FormField
              error={{
                msg: reviewForm.errors.overallCondition as string,
                touched: reviewForm.isTouched("overallCondition"),
              }}
            >
              <FormLabel
                htmlFor="review-condition"
                label="Overall Condition"
                required
              />
              <CustomDropdown
                id="review-condition"
                options={CONDITION_RATING_OPTIONS}
                value={reviewForm.values.overallCondition}
                onChange={(val) =>
                  reviewForm.setFieldValue("overallCondition", val)
                }
                placeholder="Select overall condition..."
              />
            </FormField>

            <FormField
              error={{
                msg: reviewForm.errors.assessmentNotes as string,
                touched: reviewForm.isTouched("assessmentNotes"),
              }}
            >
              <FormLabel
                htmlFor="review-notes"
                label="Assessment Notes"
                required
              />
              <RichTextArea
                id="review-notes"
                name="assessmentNotes"
                value={reviewForm.values.assessmentNotes}
                onChange={(e) =>
                  reviewForm.setFieldValue("assessmentNotes", e.target.value)
                }
                onBlur={() => reviewForm.validateField("assessmentNotes")}
                placeholder="Provide your assessment of the inspection findings..."
                rows={4}
              />
            </FormField>

            {hasRefund && (
              <FormField>
                <FormLabel
                  htmlFor="review-refund"
                  label="Security Deposit Refund Amount"
                  required
                />
                <FormInput
                  id="review-refund"
                  name="refundAmount"
                  type="text"
                  value={refundInput.displayValue}
                  onChange={refundInput.handleChange}
                  onFocus={refundInput.handleFocus}
                  onBlur={refundInput.handleBlur}
                  placeholder="0.00"
                  hasError={!!refundError}
                />
                {refundError && (
                  <span className="inspection-refund-error">{refundError}</span>
                )}
                <span className="inspection-refund-original">
                  Original deposit: {centsToDollars(depositMaxCents)}
                </span>
              </FormField>
            )}
          </ModalContent>
          <ModalFooter>
            <Button
              label="Cancel"
              className="btn btn-outline"
              onClick={() => setShowReviewModal(false)}
              disabled={isReviewing}
            />
            <Button
              label={isReviewing ? "Submitting..." : "Submit Review"}
              className="btn btn-primary"
              icon={<Icon name="bx-check-double" />}
              disabled={isReviewing || !!refundError}
              onClick={() =>
                handleReviewSubmit(() => setShowReviewModal(false))
              }
            />
          </ModalFooter>
        </Modal>

        {ExternalLinkModal}
      </div>
    </div>
  );
}
