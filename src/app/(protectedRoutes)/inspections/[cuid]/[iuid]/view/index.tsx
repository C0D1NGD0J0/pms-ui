"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Panel } from "@components/Panel";
import { formatDate } from "@utils/dateFormatter";
import { PageHeader } from "@components/PageElements";
import { StatusBadge } from "@components/Badge/StatusBadge";
import { TimelineItem, Timeline } from "@components/Timeline/Timeline";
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
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUS_BADGE,
  INSPECTION_TYPE_LABELS,
  CONDITION_STATUS_BADGE,
  getInspectorEmail,
  getInspectorName,
  getPropertyTitle,
  RoomListSidebar,
  getTenantEmail,
  RoomDetailCard,
  getTenantName,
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
  canCancel: boolean;
  canApprove: boolean;
  canReject: boolean;
  handleBack: () => void;
  handleCancel: () => void;
  handleApprove: (refundAmount?: number) => void;
  handleReject: (reason: string) => void;
  handleSelectRoom: (index: number) => void;
  handlePrev: () => void;
  handleNext: () => void;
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
  canCancel,
  canApprove,
  canReject,
  handleBack,
  handleCancel,
  handleApprove,
  handleReject,
  handleSelectRoom,
  handlePrev,
  handleNext,
}: InspectionDetailViewProps) {
  const statusBadgeStatus =
    INSPECTION_STATUS_BADGE[inspection.status] || "inactive";
  const statusLabel =
    INSPECTION_STATUS_LABELS[inspection.status] || inspection.status;
  const typeLabel = INSPECTION_TYPE_LABELS[inspection.type] || inspection.type;

  const overallConditionLabel = inspection.overallCondition
    ? CONDITION_STATUS_BADGE[inspection.overallCondition].label
    : "Not Rated";

  const subtitle = `${typeLabel} \u00B7 ${getPropertyTitle(inspection)}, Unit ${getUnitNumber(inspection)}`;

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
      {canCancel && (
        <Button
          label="Cancel"
          className="btn btn-outline"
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

  const sidebar = (
    <div className="inspection-sidebar">
      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <Icon name="bx-info-circle" /> Details
        </h4>
        <div className="inspection-sidebar-info">
          <div className="inspection-sidebar-info__item">
            <span className="inspection-sidebar-info__label">Status</span>
            <StatusBadge status={statusBadgeStatus}>{statusLabel}</StatusBadge>
          </div>
          <div className="inspection-sidebar-info__item">
            <span className="inspection-sidebar-info__label">Type</span>
            <span className="inspection-sidebar-info__value">{typeLabel}</span>
          </div>
          <div className="inspection-sidebar-info__item">
            <span className="inspection-sidebar-info__label">Scheduled</span>
            <span className="inspection-sidebar-info__value">
              {formatDate(inspection.scheduledDate, {
                displayFormat: "shortMonth",
              })}
            </span>
          </div>
          {inspection.completedDate && (
            <div className="inspection-sidebar-info__item">
              <span className="inspection-sidebar-info__label">Completed</span>
              <span className="inspection-sidebar-info__value">
                {formatDate(inspection.completedDate, {
                  displayFormat: "shortMonth",
                })}
              </span>
            </div>
          )}
          {inspection.refundInfo && (
            <div className="inspection-sidebar-info__item">
              <span className="inspection-sidebar-info__label">
                Deposit Refund
              </span>
              <span className="inspection-sidebar-info__value">
                {inspection.refundInfo.isRefunded
                  ? `Refunded: $${inspection.refundInfo.amount.toLocaleString()}`
                  : `Pending: $${inspection.refundInfo.amount.toLocaleString()}`}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <Icon name="bx-user" /> Inspector
        </h4>
        <div className="inspection-person-card">
          <span className="inspection-person-card__name">
            {getInspectorName(inspection)}
          </span>
          <span className="inspection-person-card__email">
            {getInspectorEmail(inspection)}
          </span>
        </div>
      </div>

      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <Icon name="bx-user-circle" /> Tenant
        </h4>
        <div className="inspection-person-card">
          <span className="inspection-person-card__name">
            {getTenantName(inspection)}
          </span>
          <span className="inspection-person-card__email">
            {getTenantEmail(inspection)}
          </span>
          <span className="inspection-person-card__detail">
            Acknowledged:{" "}
            {inspection.tenantAcknowledgedAt
              ? formatDate(inspection.tenantAcknowledgedAt, {
                  displayFormat: "shortMonth",
                })
              : "Pending"}
          </span>
        </div>
      </div>

      <div className="sidebar-panel sidebar-timeline">
        <h4 className="sidebar-panel__header">
          <Icon name="bx-time" /> Timeline
        </h4>
        <Timeline items={timelineItems} />
      </div>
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

        <div className="inspection-overview-bar">
          <div className="inspection-overview-bar__item">
            <div className="inspection-overview-bar__value">{roomsCount}</div>
            <div className="inspection-overview-bar__label">Rooms</div>
          </div>
          <div className="inspection-overview-bar__item">
            <div className="inspection-overview-bar__value">{itemsRated}</div>
            <div className="inspection-overview-bar__label">Items Rated</div>
          </div>
          <div className="inspection-overview-bar__item">
            <div className="inspection-overview-bar__value">
              {overallConditionLabel}
            </div>
            <div className="inspection-overview-bar__label">
              Overall Condition
            </div>
          </div>
          <div className="inspection-overview-bar__item">
            <div className="inspection-overview-bar__value">
              {inspection.rooms.reduce(
                (sum, r) => sum + (r.media?.length || 0),
                0
              )}
            </div>
            <div className="inspection-overview-bar__label">Photos</div>
          </div>
        </div>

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

            {inspection.status === InspectionStatus.DISPUTED &&
              inspection.disputeNotes && (
                <Panel header={{ title: "Dispute" }}>
                  <p className="inspection-dispute-text">
                    {inspection.disputeNotes}
                  </p>
                </Panel>
              )}

            {inspection.overallNotes && (
              <Panel header={{ title: "Overall Notes" }}>
                <p className="inspection-overall-notes">
                  {inspection.overallNotes}
                </p>
              </Panel>
            )}
          </div>

          <div className="inspection-detail-layout__sidebar">{sidebar}</div>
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
                  {inspection.refundInfo.amount.toLocaleString()}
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
              inspector will be notified and can revise and resubmit.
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
      </div>
    </div>
  );
}
