"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { PageHeader } from "@components/PageElements";
import { TimelineItem } from "@components/Timeline/Timeline";
import { CollapsibleSection } from "@components/CollapsibleSection";
import {
  InspectionStatus,
  IInspectionRoom,
  IInspection,
} from "@interfaces/inspection.interface";
import {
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
  INSPECTION_TYPE_LABELS,
  InspectionOverviewBar,
  InspectionInfoSidebar,
  InspectionNotesPanel,
  getInspectorName,
  getPropertyTitle,
  AIAnalysisPanel,
  RoomListSidebar,
  RoomDetailCard,
  getUnitNumber,
} from "@components/Inspection";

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
  canApprove: boolean;
  canReject: boolean;
  canGenerateReport: boolean;
  hasReport: boolean;
  isGeneratingReport: boolean;
  handleBack: () => void;
  handleEdit: () => void;
  handleCancel: () => void;
  handleApprove: (refundAmount?: number) => void;
  handleReject: (reason: string) => void;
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
  canApprove,
  canReject,
  canGenerateReport,
  hasReport,
  isGeneratingReport,
  handleBack,
  handleEdit,
  handleCancel,
  handleApprove,
  handleReject,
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

  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [refundAmount, setRefundAmount] = useState(
    inspection.refundInfo?.amount?.toString() || ""
  );

  const onApproveClick = () => {
    if (inspection.refundInfo && !inspection.refundInfo.isRefunded) {
      setShowApproveModal(true);
    } else {
      handleApprove();
    }
  };

  const parsedRefund = parseFloat(refundAmount) || 0;
  const depositMax = inspection.refundInfo?.amount || 0;
  const refundError =
    parsedRefund < 0
      ? "Amount cannot be negative"
      : parsedRefund > depositMax
        ? `Amount cannot exceed original deposit ($${depositMax.toLocaleString()})`
        : "";

  const onConfirmApproval = () => {
    if (refundError) return;
    const amount = inspection.refundInfo ? parsedRefund : undefined;
    handleApprove(amount);
    setShowApproveModal(false);
  };

  const headerActions = (
    <div className="flex-row gap-xs">
      {canGenerateReport && (
        <Button
          label={hasReport ? "Download Report" : "Generate Report"}
          className="btn btn-outline"
          icon={<Icon name={hasReport ? "bx-download" : "bx-file"} />}
          onClick={handleGenerateReport}
          disabled={isGeneratingReport}
        />
      )}
      {canEdit && (
        <Button
          label="Edit"
          className="btn btn-primary"
          icon={<Icon name="bx-edit" />}
          onClick={handleEdit}
        />
      )}
      {canCancel && (
        <Button
          label="Cancel"
          className="btn btn-danger"
          icon={<Icon name="bx-x-circle" />}
          onClick={handleCancel}
        />
      )}
      {canReject && (
        <Button
          label="Reject"
          className="btn btn-outline"
          icon={<Icon name="bx-x-circle" />}
          onClick={() => setShowRejectModal(true)}
        />
      )}
      {canApprove && (
        <Button
          label="Approve"
          className="btn btn-primary"
          icon={<Icon name="bx-check-circle" />}
          onClick={onApproveClick}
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

        <InspectionOverviewBar
          roomsCount={roomsCount}
          itemsRated={itemsRated}
          overallConditionLabel={overallConditionLabel}
          photosCount={photosCount}
        />

        <div className="inspection-detail-layout">
          <div className="inspection-detail-layout__main">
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
                <CollapsibleSection
                  title="Dispute"
                  icon="bx-error-circle"
                  variant="dispute"
                  defaultOpen={false}
                >
                  <p className="inspection-dispute-text">
                    {inspection.disputeNotes.text}
                  </p>
                </CollapsibleSection>
              )}

            {inspection.overallNotes?.text && (
              <CollapsibleSection
                title="Overall Notes"
                icon="bx-note"
                variant="notes"
                defaultOpen={false}
              >
                <div className="inspection-notes__list">
                  <div className="inspection-notes__item">
                    <div className="inspection-notes__item-header">
                      <span className="inspection-notes__author">
                        <Icon name="bx-user" /> {getInspectorName(inspection)}
                      </span>
                      {inspection.completedDate && (
                        <span className="inspection-notes__date">
                          {new Date(
                            inspection.completedDate
                          ).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                    <p className="inspection-notes__text">
                      {inspection.overallNotes.text}
                    </p>
                  </div>
                </div>
              </CollapsibleSection>
            )}

            <CollapsibleSection
              title="Internal Notes"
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
          </div>

          <div className="inspection-detail-layout__sidebar">
            <InspectionInfoSidebar
              inspection={inspection}
              timelineItems={timelineItems}
            />
          </div>
        </div>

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

            {inspection.refundInfo && !inspection.refundInfo.isRefunded && (
              <FormField>
                <FormLabel
                  htmlFor="refund-amount"
                  label="Security Deposit Refund Amount"
                  required
                />
                <FormInput
                  id="refund-amount"
                  name="refundAmount"
                  type="number"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  placeholder="Enter refund amount..."
                  hasError={!!refundError}
                />
                {refundError && (
                  <span className="inspection-refund-error">{refundError}</span>
                )}
                <span className="inspection-refund-original">
                  Original deposit: $
                  {(inspection.refundInfo.amount / 100).toLocaleString(
                    undefined,
                    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                  )}
                </span>
              </FormField>
            )}
          </ModalContent>
          <ModalFooter>
            <Button
              label="Cancel"
              className="btn btn-outline"
              onClick={() => setShowApproveModal(false)}
            />
            <Button
              label="Approve & Refund"
              className="btn btn-primary"
              icon={<Icon name="bx-check-circle" />}
              disabled={!!refundError}
              onClick={onConfirmApproval}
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
            <FormField>
              <FormLabel
                htmlFor="reject-reason"
                label="Reason for rejection"
                required
              />
              <RichTextArea
                id="reject-reason"
                name="rejectReason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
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
                setRejectReason("");
              }}
            />
            <Button
              label="Reject Inspection"
              className="btn btn-danger"
              icon={<Icon name="bx-x-circle" />}
              disabled={rejectReason.trim().length < 10}
              onClick={() => {
                handleReject(rejectReason);
                setShowRejectModal(false);
                setRejectReason("");
              }}
            />
          </ModalFooter>
        </Modal>

        {ExternalLinkModal}
      </div>
    </div>
  );
}
