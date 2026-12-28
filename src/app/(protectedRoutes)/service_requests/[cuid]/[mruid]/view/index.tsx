import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { PriorityBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { useTabsContext } from "@components/Tab/hook";
import { formatCurrency } from "@utils/currencyMapper";
import { SidebarLayout } from "@components/SidebarLayout";
import type { MediaItem } from "@components/ImageGallery";
import { useFeatureAccess } from "@hooks/useFeatureAccess";
import { IUnifiedPermissions } from "@interfaces/permission.interface";
import { TabContainer } from "@components/Tab/components/TabContainer";
import type { WorkOrderRow, InvoiceRow } from "@components/ServiceRequest";
import {
  buildServiceRequestTimeline,
  SR_PORTAL_ROLE,
} from "@utils/timelineBuilders";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import { SubmitInvoiceModal } from "@maintenanceRequest/[mruid]/components/SubmitInvoiceModal";
import {
  MR_STATUS_BADGE_MAP as STATUS_BADGE_MAP,
  MR_CATEGORY_LABEL as CATEGORY_LABEL,
  MR_STATUS_LABEL as STATUS_LABEL,
  WO_STATUS_BADGE,
  WO_STATUS_LABEL,
} from "@utils/statusMaps";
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
  MRPriority,
} from "@interfaces/maintenanceRequest.interface";
import {
  SRFinalizeCompletionModal,
  SRDeclineAssignmentModal,
  SRAcceptAssignmentModal,
  SRCompleteRequestModal,
  SRApproveInvoiceModal,
  SRRequestDetailsPanel,
  SRCancelRequestModal,
  SRRejectInvoiceModal,
  SRWorkOrderReadOnly,
  SRAssignVendorModal,
  SRAttachmentsPanel,
  SRInvoiceReadOnly,
  SRCompletionNotes,
  SRTechnicianCard,
  SRWorkOrderModal,
  SRWorkOrderPanel,
  SRWorkOrderTable,
  SRPayVendorModal,
  SRPropertyPanel,
  SRTimelinePanel,
  SRInvoiceTable,
  SRAccessPanel,
} from "@components/ServiceRequest";

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

const buildTimeline = (r: MaintenanceRequest) =>
  buildServiceRequestTimeline(r, SR_PORTAL_ROLE.PM);

function ViewInvoiceButton() {
  const { setActiveTabId } = useTabsContext();
  return (
    <Button
      label="View Invoice"
      className="btn btn-outline btn-sm"
      icon={<Icon name="bx-receipt" />}
      onClick={() => setActiveTabId("work-invoice")}
    />
  );
}

interface ServiceRequestDetailViewProps {
  cuid: string;
  mruid: string;
  acceptAISuggestion: () => void;
  dismissAISuggestion: () => void;
  isAcceptingAI: boolean;
  isDismissingAI: boolean;
  request: MaintenanceRequest | null;
  isLoading: boolean;
  permissions: IUnifiedPermissions;
  vendors: { value: string; label: string }[];
  mediaItems: MediaItem[];
  isActive: boolean;
  showAssignModal: boolean;
  showAcceptModal: boolean;
  showDeclineModal: boolean;
  showCompleteModal: boolean;
  showInvoiceModal: boolean;
  showCancelModal: boolean;
  showRejectModal: boolean;
  showApproveModal: boolean;
  showWorkOrderViewModal: boolean;
  setShowAssignModal: (v: boolean) => void;
  setShowAcceptModal: (v: boolean) => void;
  setShowDeclineModal: (v: boolean) => void;
  setShowCompleteModal: (v: boolean) => void;
  setShowInvoiceModal: (v: boolean) => void;
  setShowCancelModal: (v: boolean) => void;
  setShowRejectModal: (v: boolean) => void;
  setShowApproveModal: (v: boolean) => void;
  setShowWorkOrderViewModal: (v: boolean) => void;
  canEdit: boolean;
  handleEditRequest: () => void;
  handleBack: () => void;
  handleAssignVendor: (p: AssignVendorPayload) => void;
  handleMarkWorkDone: (p: CompleteMaintenancePayload) => void;
  handleFinalizeCompletion: () => void;
  handleSubmitInvoice: (p: SubmitInvoicePayload) => void;
  handleCancelRequest: (p: CancelMaintenancePayload) => void;
  handleRejectInvoice: (p: RejectInvoicePayload) => void;
  handleDeclineAssignment: (p: DeclineAssignmentPayload) => void;
  handleAcceptAssignment: (p: AcceptAssignmentPayload) => void;
  reviewWorkOrder: (p: ReviewWorkOrderPayload) => Promise<unknown>;
  isReviewingWorkOrder: boolean;
  approveInvoice: (options?: { isBillable?: boolean }) => void;
  isApprovingInvoice: boolean;
  submitWorkOrder: (p: SubmitWorkOrderPayload) => void;
  isSubmittingWorkOrder: boolean;
  showPayVendorModal: boolean;
  setShowPayVendorModal: (v: boolean) => void;
  handlePayVendor: () => void;
  isPayingVendor: boolean;
  showFinalizeModal: boolean;
  setShowFinalizeModal: (v: boolean) => void;
  handleConfirmFinalize: () => void;
  isFinalizingCompletion: boolean;
  isActionPending: boolean;
}

export function ServiceRequestDetailView({
  cuid,
  mruid,
  request,
  isLoading,
  permissions,
  vendors,
  mediaItems,
  isActive,
  showAssignModal,
  showAcceptModal,
  showDeclineModal,
  showCompleteModal,
  showInvoiceModal,
  showCancelModal,
  showRejectModal,
  showApproveModal,
  showWorkOrderViewModal,
  setShowAssignModal,
  setShowAcceptModal,
  setShowDeclineModal,
  setShowCompleteModal,
  setShowInvoiceModal,
  setShowCancelModal,
  setShowRejectModal,
  setShowApproveModal,
  setShowWorkOrderViewModal,
  canEdit,
  handleBack,
  handleEditRequest,
  handleAssignVendor,
  handleMarkWorkDone,
  handleFinalizeCompletion,
  handleSubmitInvoice,
  handleCancelRequest,
  handleRejectInvoice,
  handleDeclineAssignment,
  handleAcceptAssignment,
  reviewWorkOrder,
  isReviewingWorkOrder,
  approveInvoice,
  isApprovingInvoice,
  submitWorkOrder,
  isSubmittingWorkOrder,
  showPayVendorModal,
  setShowPayVendorModal,
  handlePayVendor,
  isPayingVendor,
  showFinalizeModal,
  setShowFinalizeModal,
  handleConfirmFinalize,
  isFinalizingCompletion,
  acceptAISuggestion,
  dismissAISuggestion,
  isAcceptingAI,
  isDismissingAI,
  isActionPending,
}: ServiceRequestDetailViewProps) {
  const t = useTranslations();
  const vendorAccess = useFeatureAccess("vendorManagement");
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRow | null>(
    null
  );
  const [selectedWorkOrder, setSelectedWorkOrder] =
    useState<WorkOrderRow | null>(null);

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="page">
          <Loading description="Loading request…" />
        </div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="page-container">
        <div className="page">
          <EmptyState
            type="error"
            title="Request not found"
            description="This service request does not exist or you do not have access."
            action={
              <Button
                label="Back to Service Requests"
                className="btn btn-primary"
                onClick={() => window.history.back()}
              />
            }
          />
        </div>
      </div>
    );
  }

  const openAssignModal = () =>
    vendorAccess.locked
      ? vendorAccess.promptUpgrade()
      : setShowAssignModal(true);
  const assignIcon = (name: string) => (
    <Icon name={vendorAccess.locked ? "bx-lock-alt" : name} />
  );

  const headerActions = (
    <div className="mr-request-header__actions">
      <Button
        label="Back"
        className="btn btn-outline"
        icon={<Icon name="bx-arrow-back" />}
        onClick={handleBack}
      />
      {canEdit && (
        <Button
          label="Edit Request"
          className="btn btn-outline"
          icon={<Icon name="bx-edit" />}
          onClick={handleEditRequest}
          disabled={isActionPending}
        />
      )}
      {permissions.isManagerOrAbove &&
        vendorAccess.visible &&
        request.status === "open" && (
          <Button
            label="Assign Vendor"
            className="btn btn-primary"
            icon={assignIcon("bx-user-plus")}
            iconPosition={vendorAccess.locked ? "right" : "left"}
            onClick={openAssignModal}
            disabled={isActionPending}
          />
        )}
      {permissions.isManagerOrAbove &&
        vendorAccess.visible &&
        request.status === "assigned" && (
          <Button
            label="Reassign"
            className="btn btn-outline"
            icon={assignIcon("bx-transfer")}
            iconPosition={vendorAccess.locked ? "right" : "left"}
            onClick={openAssignModal}
            disabled={isActionPending}
          />
        )}
      {permissions.isManagerOrAbove &&
        request.status === "in_progress" &&
        request.workOrder?.status !== "pending_review" && (
          <Button
            label="Mark Work Done"
            className="btn btn-primary"
            icon={<Icon name="bx-check-double" />}
            onClick={() => setShowCompleteModal(true)}
            disabled={isActionPending}
          />
        )}
      {permissions.isManagerOrAbove &&
        request.status === "awaiting_invoice" &&
        request.invoice?.status !== "pending" && (
          <Button
            label="Finalize & Complete"
            className="btn btn-success"
            icon={<Icon name="bx-check-circle" />}
            onClick={handleFinalizeCompletion}
            disabled={isActionPending}
          />
        )}
      {permissions.isManagerOrAbove &&
        request.invoice?.status === "pending" && (
          <>
            <Button
              label="Approve Invoice"
              className="btn btn-primary"
              icon={<Icon name="bx-check" />}
              onClick={() => setShowApproveModal(true)}
              disabled={isActionPending}
            />
            <Button
              label="Reject Invoice"
              className="btn btn-outline"
              icon={<Icon name="bx-x" />}
              onClick={() => setShowRejectModal(true)}
              disabled={isActionPending}
            />
          </>
        )}
      {permissions.isVendor && request.status === "assigned" && (
        <>
          {request.workOrder?.status === "pending_review" && (
            <span className="mr-wo-pending-chip">
              <Icon name="bx-time-five" /> Work Order Under Review
            </span>
          )}
          <Button
            label="Accept"
            className="btn btn-primary"
            icon={<Icon name="bx-check" />}
            disabled={
              request.workOrder?.status === "pending_review" ||
              request.workOrder?.status === "rejected" ||
              isActionPending
            }
            onClick={() => setShowAcceptModal(true)}
          />
          <Button
            label="Decline"
            className="btn btn-outline-danger"
            icon={<Icon name="bx-x" />}
            onClick={() => setShowDeclineModal(true)}
            disabled={isActionPending}
          />
        </>
      )}
      {permissions.isVendor && request.status === "in_progress" && (
        <>
          <Button
            label="Mark Work Done"
            className="btn btn-primary"
            icon={<Icon name="bx-check-double" />}
            onClick={() => setShowCompleteModal(true)}
            disabled={isActionPending}
          />
          <Button
            label="Submit Invoice"
            className="btn btn-outline"
            icon={<Icon name="bx-receipt" />}
            onClick={() => setShowInvoiceModal(true)}
            disabled={isActionPending}
          />
        </>
      )}
      {isActive &&
        ((permissions.isManagerOrAbove &&
          request.workOrder?.status !== "pending_review") ||
          (permissions.isTenant &&
            ["pending", "open"].includes(request.status))) && (
          <Button
            label="Cancel"
            className="btn btn-outline-danger"
            icon={<Icon name="bx-x-circle" />}
            onClick={() => setShowCancelModal(true)}
            disabled={isActionPending}
          />
        )}
    </div>
  );

  const sidebar = (
    <div className="mr-sidebar">
      <SRPropertyPanel
        propertyUnit={request.propertyUnit}
        locationDescription={request.locationDescription}
      />

      {permissions.isManagerOrAbove && request.tenantName && (
        <div className="sidebar-panel">
          <h4 className="sidebar-panel__header">
            <Icon name="bx-user" /> Tenant
          </h4>
          <div className="mr-person-card">
            <div className="mr-person-card__avatar">
              {initials(request.tenantName)}
            </div>
            <div className="mr-person-card__info">
              <p className="mr-person-card__name">{request.tenantName}</p>
              <p className="mr-person-card__role">Tenant</p>
            </div>
          </div>
        </div>
      )}

      <SRTimelinePanel items={buildTimeline(request)} />

      <SRAccessPanel
        permissionToEnter={request.permissionToEnter}
        hasPet={request.hasPet ?? false}
        availabilityInfo={request.availabilityInfo}
      />
    </div>
  );

  const aiAnalysis = request.aiAnalysis;
  const aiStatus = !aiAnalysis
    ? "none"
    : aiAnalysis.accepted === true
      ? "accepted"
      : aiAnalysis.accepted === false
        ? "dismissed"
        : (aiAnalysis.confidence ?? 0) > 0
          ? "ready"
          : "analyzing";

  const overviewTab = (
    <>
      {/* AI Triage Panel — visible to all internal staff, actions gated to manager+ */}
      {!permissions.isTenant && !permissions.isVendor && aiAnalysis && (
        <div className="flex-row mr-ai-card__triage-panel">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader
                headerTitleComponent={
                  <div className="mr-ai-card__panel-header">
                    <Icon name="bx-brain" />
                    <span>AI Triage</span>
                    {aiStatus === "analyzing" && (
                      <StatusBadge status="in-progress">Analyzing</StatusBadge>
                    )}
                    {aiStatus === "ready" && (
                      <StatusBadge status="warning">Needs Review</StatusBadge>
                    )}
                    {aiStatus === "accepted" && (
                      <StatusBadge status="active">Applied</StatusBadge>
                    )}
                    {aiStatus === "dismissed" && (
                      <StatusBadge status="inactive">Dismissed</StatusBadge>
                    )}
                  </div>
                }
              />
              <PanelContent>
                {aiStatus === "analyzing" && (
                  <div className="mr-ai-card__analyzing">
                    <Icon name="bx-loader-alt" spin />
                    <span>AI is analyzing this request...</span>
                  </div>
                )}

                {(aiStatus === "ready" ||
                  aiStatus === "accepted" ||
                  aiStatus === "dismissed") && (
                  <div
                    className={`mr-ai-card__body${aiStatus === "dismissed" ? " mr-ai-card__body--faded" : ""}`}
                  >
                    {aiAnalysis.confidence != null && (
                      <div className="mr-ai-card__row">
                        <span className="mr-ai-card__row-label">
                          Confidence
                        </span>
                        <span
                          className={`mr-ai-card__confidence${
                            Math.round(aiAnalysis.confidence * 100) >= 80
                              ? " mr-ai-card__confidence--high"
                              : Math.round(aiAnalysis.confidence * 100) < 50
                                ? " mr-ai-card__confidence--low"
                                : ""
                          }`}
                        >
                          {Math.round(aiAnalysis.confidence * 100)}%
                        </span>
                      </div>
                    )}
                    {aiAnalysis.suggestedCategory && (
                      <div className="mr-ai-card__row">
                        <span className="mr-ai-card__row-label">Category</span>
                        <span className="mr-ai-chip mr-ai-chip--category">
                          {aiAnalysis.suggestedCategory}
                        </span>
                      </div>
                    )}
                    {aiAnalysis.suggestedPriority && (
                      <div className="mr-ai-card__row">
                        <span className="mr-ai-card__row-label">Priority</span>
                        <span
                          className={`mr-ai-chip mr-ai-chip--priority mr-ai-chip--${aiAnalysis.suggestedPriority}`}
                        >
                          {aiAnalysis.suggestedPriority}
                        </span>
                      </div>
                    )}
                    {aiAnalysis.suggestedVendorName && (
                      <div className="mr-ai-card__row">
                        <span className="mr-ai-card__row-label">Vendor</span>
                        <span className="mr-ai-card__vendor-name">
                          {aiAnalysis.suggestedVendorName}
                        </span>
                      </div>
                    )}
                    {aiAnalysis.reasoning && (
                      <p className="mr-ai-card__reasoning">
                        {aiAnalysis.reasoning}
                      </p>
                    )}
                  </div>
                )}

                {aiStatus === "ready" && permissions.isManagerOrAbove && (
                  <div className="mr-ai-card__footer">
                    <Button
                      label="Accept Suggestions"
                      className="btn btn-primary btn-sm"
                      type="button"
                      onClick={acceptAISuggestion}
                      loading={isAcceptingAI}
                      disabled={isAcceptingAI || isDismissingAI}
                    />
                    <Button
                      label="Dismiss"
                      className="btn btn-outline btn-sm"
                      type="button"
                      onClick={dismissAISuggestion}
                      loading={isDismissingAI}
                      disabled={isAcceptingAI || isDismissingAI}
                    />
                  </div>
                )}

                {aiStatus === "accepted" && (
                  <p className="mr-ai-card__status-note success">
                    <Icon name="bx-check-circle" /> Suggestions were applied to
                    this request.
                  </p>
                )}

                {aiStatus === "dismissed" && (
                  <p className="mr-ai-card__status-note muted">
                    <Icon name="bx-x-circle" /> Suggestions were reviewed and
                    dismissed.
                  </p>
                )}
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}

      {!permissions.isTenant &&
        !permissions.isVendor &&
        request.workOrder?.status === "pending_review" && (
          <div className="flex-row">
            <SRWorkOrderReadOnly
              currency={request.currency ?? undefined}
              workOrder={request.workOrder}
              canReview={permissions.isManagerOrAbove}
              onApprove={() => reviewWorkOrder({ action: "approve" })}
              onReject={(reason) =>
                reviewWorkOrder({ action: "reject", rejectionReason: reason })
              }
              isReviewing={isReviewingWorkOrder}
            />
          </div>
        )}

      <div className="flex-row">
        <SRRequestDetailsPanel request={request} />
      </div>

      {!permissions.isVendor &&
        (request.vendorId || (permissions.isManagerOrAbove && isActive)) && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: "Assignment" }} />
                <PanelContent>
                  <div className="mr-panel-body">
                    {request.vendorId ? (
                      <>
                        <div className="mr-person-card">
                          <div className="mr-person-card__avatar">
                            <Icon name="bx-wrench" />
                          </div>
                          <div className="mr-person-card__info">
                            <p className="mr-person-card__name">
                              {request.vendorName || t("options.roles.vendor")}
                            </p>
                            <p className="mr-person-card__role">
                              Assigned{" "}
                              {formatDate(request.assignedAt, {
                                displayFormat: "shortMonth",
                              })}
                            </p>
                          </div>
                          {request.invoice?.status !== "approved" && (
                            <StatusBadge
                              status={
                                STATUS_BADGE_MAP[request.status] ?? "inactive"
                              }
                            >
                              {STATUS_LABEL[request.status] ?? request.status}
                            </StatusBadge>
                          )}
                        </div>
                        {request.assignedTechnician && (
                          <SRTechnicianCard
                            technician={request.assignedTechnician}
                            headerLabel="Technician on Site"
                          />
                        )}
                        {!permissions.isVendor &&
                          request.status === "awaiting_invoice" &&
                          request.invoice?.status === "approved" && (
                            <div className="mr-panel-actions">
                              <ViewInvoiceButton />
                              <StatusBadge status="completed">
                                Invoice Approved
                              </StatusBadge>
                            </div>
                          )}
                        {permissions.isTenant &&
                          !request.invoice &&
                          request.workOrder && (
                            <div className="mr-panel-actions">
                              <Button
                                label="View Work Order"
                                className="btn btn-outline btn-sm"
                                icon={<Icon name="bx-clipboard" />}
                                onClick={() => setShowWorkOrderViewModal(true)}
                              />
                              <StatusBadge
                                status={
                                  WO_STATUS_BADGE[request.workOrder.status]
                                }
                              >
                                {WO_STATUS_LABEL[request.workOrder.status]}
                              </StatusBadge>
                            </div>
                          )}
                      </>
                    ) : (
                      <div className="mr-unassigned-prompt">
                        <div className="mr-unassigned-prompt__icon">
                          <Icon name="bx-user-x" />
                        </div>
                        <div className="mr-unassigned-prompt__content">
                          <p className="mr-unassigned-prompt__title">
                            No vendor assigned yet
                          </p>
                          <p className="mr-unassigned-prompt__desc">
                            Assign a vendor to get this request in progress.
                          </p>
                        </div>
                        {request.status === "open" && vendorAccess.visible && (
                          <Button
                            label="Assign Vendor"
                            className="btn btn-primary btn-sm"
                            icon={assignIcon("bx-user-plus")}
                            iconPosition={
                              vendorAccess.locked ? "right" : "left"
                            }
                            onClick={openAssignModal}
                            disabled={isActionPending}
                          />
                        )}
                      </div>
                    )}
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        )}

      {permissions.isVendor && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Your Assignment" }} />
              <PanelContent>
                <div className="mr-panel-body">
                  <div className="info-grid">
                    <div className="info-row">
                      <span className="info-label">Assigned On</span>
                      <span className="info-value">
                        {formatDate(request.assignedAt, {
                          displayFormat: "shortMonth",
                        })}
                      </span>
                    </div>
                    {request.scheduledDate && (
                      <div className="info-row">
                        <span className="info-label">Scheduled Date</span>
                        <span className="info-value">
                          {formatDate(request.scheduledDate, {
                            displayFormat: "shortMonth",
                          })}
                        </span>
                      </div>
                    )}
                    {request.estimatedCost !== undefined && (
                      <div className="info-row">
                        <span className="info-label">Estimated Budget</span>
                        <span className="info-value info-value--highlight">
                          {formatCurrency(
                            request.estimatedCost,
                            request.currency ?? undefined
                          )}
                        </span>
                      </div>
                    )}
                    <div className="info-row">
                      <span className="info-label">Permission to Enter</span>
                      <span className="info-value">
                        <span
                          className={
                            request.permissionToEnter
                              ? "mr-access-yes"
                              : "mr-access-no"
                          }
                        >
                          {request.permissionToEnter
                            ? "✓ Granted"
                            : "✗ Not granted"}
                        </span>
                      </span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Pets on Premises</span>
                      <span className="info-value">
                        <span
                          className={
                            request.hasPet ? "mr-pets-yes" : "mr-access-no"
                          }
                        >
                          {request.hasPet ? "Yes — please be aware" : "No"}
                        </span>
                      </span>
                    </div>
                  </div>
                  {request.assignedTechnician && (
                    <SRTechnicianCard
                      technician={request.assignedTechnician}
                      headerLabel="Assigned Technician"
                    />
                  )}
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}

      {(request.completionNotes?.length ?? 0) > 0 && (
        <div className="flex-row">
          <PanelsWrapper>
            <SRCompletionNotes
              currency={request.currency ?? undefined}
              notes={request.completionNotes!}
              actualCost={request.actualCost}
            />
          </PanelsWrapper>
        </div>
      )}
    </>
  );

  const hasAnyWorkOrder = !!(
    request.workOrder || (request.workOrderHistory?.length ?? 0) > 0
  );
  const woCount =
    (request.workOrder ? 1 : 0) + (request.workOrderHistory?.length ?? 0);

  // Vendor can submit/resubmit when in_progress and no WO or WO is rejected
  const vendorCanSubmitWO =
    permissions.isVendor &&
    request.status === "in_progress" &&
    (!request.workOrder || request.workOrder.status === "rejected");

  const workOrderTab = vendorCanSubmitWO ? (
    <>
      <div className="flex-row">
        <PanelsWrapper>
          <SRWorkOrderPanel
            cuid={cuid}
            mruid={mruid}
            workOrder={request.workOrder}
            isActive={true}
            onSubmit={submitWorkOrder}
            isSubmitting={isSubmittingWorkOrder}
            availabilityInfo={request.availabilityInfo}
            scheduledDate={request.scheduledDate}
          />
        </PanelsWrapper>
      </div>
      {(request.workOrderHistory?.length ?? 0) > 0 && (
        <div className="flex-row">
          <SRWorkOrderTable request={request} onView={setSelectedWorkOrder} />
        </div>
      )}
    </>
  ) : !hasAnyWorkOrder ? (
    <EmptyState
      icon={<Icon name="bx-clipboard" />}
      title="No work order yet"
      description={
        permissions.isVendor
          ? "Accept the assignment before submitting a work order."
          : "The assigned vendor has not submitted a work order yet."
      }
    />
  ) : selectedWorkOrder ? (
    <div className="flex-row">
      <SRWorkOrderReadOnly
        currency={request.currency ?? undefined}
        workOrder={selectedWorkOrder}
        onClose={() => setSelectedWorkOrder(null)}
        canReview={
          permissions.isManagerOrAbove &&
          selectedWorkOrder.status === "pending_review" &&
          selectedWorkOrder.isCurrent
        }
        onApprove={async () => {
          await reviewWorkOrder({ action: "approve" });
          setSelectedWorkOrder(null);
        }}
        onReject={async (reason) => {
          await reviewWorkOrder({ action: "reject", rejectionReason: reason });
          setSelectedWorkOrder(null);
        }}
        isReviewing={isReviewingWorkOrder}
      />
    </div>
  ) : (
    <div className="flex-row">
      <SRWorkOrderTable request={request} onView={setSelectedWorkOrder} />
    </div>
  );

  const invoiceCount = request.invoice ? 1 : 0;

  const invoiceTab = !request.invoice ? (
    <EmptyState
      icon={<Icon name="bx-receipt" />}
      title="No invoice yet"
      description={
        permissions.isVendor
          ? "Submit an invoice once you have completed the work."
          : "The assigned vendor has not submitted an invoice yet."
      }
      action={
        permissions.isVendor && request.status === "in_progress" ? (
          <Button
            label="Submit Invoice"
            className="btn btn-primary"
            icon={<Icon name="bx-receipt" />}
            onClick={() => setShowInvoiceModal(true)}
            disabled={isActionPending}
          />
        ) : undefined
      }
    />
  ) : selectedInvoice ? (
    <div className="flex-row">
      <SRInvoiceReadOnly
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      >
        {permissions.isManagerOrAbove &&
          selectedInvoice.status === "pending" && (
            <div className="mr-panel-actions">
              <Button
                label="Approve Invoice"
                className="btn btn-primary"
                icon={<Icon name="bx-check" />}
                onClick={() => setShowApproveModal(true)}
                disabled={isActionPending}
              />
              <Button
                label="Reject Invoice"
                className="btn btn-outline-danger"
                icon={<Icon name="bx-x" />}
                onClick={() => setShowRejectModal(true)}
                disabled={isActionPending}
              />
            </div>
          )}
        {permissions.isManagerOrAbove &&
          selectedInvoice.status === "approved" &&
          selectedInvoice.vendorPayoutStatus !== "paid" &&
          selectedInvoice.tenantPaymentStatus === "paid" && (
            <div className="mr-panel-actions">
              <Button
                label={isPayingVendor ? "Processing..." : "Pay Vendor"}
                className="btn btn-primary"
                icon={
                  <Icon
                    name={
                      isPayingVendor ? "bx-loader-alt bx-spin" : "bx-transfer"
                    }
                  />
                }
                onClick={() => setShowPayVendorModal(true)}
                disabled={isActionPending}
              />
            </div>
          )}
        {permissions.isManagerOrAbove &&
          selectedInvoice.status === "approved" &&
          selectedInvoice.vendorPayoutStatus !== "paid" &&
          selectedInvoice.tenantPaymentStatus !== "paid" && (
            <p className="mr-invoice-note">
              <Icon name="bx-info-circle" /> Awaiting tenant payment before
              vendor can be paid.
            </p>
          )}
      </SRInvoiceReadOnly>
    </div>
  ) : (
    <div className="flex-row">
      <SRInvoiceTable
        invoices={[request.invoice]}
        onView={setSelectedInvoice}
      />
    </div>
  );

  const tabItems = [
    { id: "overview", label: "Overview", content: overviewTab },
    {
      id: "media",
      label: `Media${mediaItems.length > 0 ? ` (${mediaItems.length})` : ""}`,
      content: <SRAttachmentsPanel mediaItems={mediaItems} />,
    },
    ...(!permissions.isTenant
      ? [
          {
            id: "work-invoice",
            label: `Work Order & Invoice${woCount + invoiceCount > 0 ? ` (${woCount + invoiceCount})` : ""}`,
            content: (() => {
              const invoiceFirst = request.invoice?.status === "pending";
              return (
                <div className="flex-col gap-lg">
                  {invoiceFirst ? (
                    <>
                      {invoiceTab}
                      <hr className="mr-tab-divider" />
                      {workOrderTab}
                    </>
                  ) : (
                    <>
                      {workOrderTab}
                      <hr className="mr-tab-divider" />
                      {invoiceTab}
                    </>
                  )}
                </div>
              );
            })(),
          },
        ]
      : []),
  ];

  return (
    <div className="page-container">
      <div className="page mr-detail-page">
        <PageHeader
          title=""
          breadcrumbItems={[
            { title: "Dashboard", href: `/dashboard` },
            { title: "Service Requests", href: `/service_requests/${cuid}` },
            { title: request.mruid },
          ]}
        />

        <div className="mr-request-header">
          <div className="mr-request-header__info">
            <h1 className="mr-request-header__title">
              {request.title}
              <StatusBadge status={STATUS_BADGE_MAP[request.status]}>
                {request.status === "awaiting_invoice" && request.invoice
                  ? request.invoice.status === "approved"
                    ? "Invoice Approved"
                    : "Invoice Under Review"
                  : STATUS_LABEL[request.status]}
              </StatusBadge>
              <PriorityBadge priority={request.priority as MRPriority} />
            </h1>
            <div className="mr-request-header__meta">
              <span className="mr-ref-chip-dark">{request.mruid}</span>
              <span className="mr-dot-sep" />
              <Icon name="bx-category" />
              {CATEGORY_LABEL[request.category]}
              {request.propertyAddress && (
                <>
                  <span className="mr-dot-sep" />
                  <Icon name="bx-map" />
                  {request.propertyAddress}
                </>
              )}
            </div>
          </div>
          {headerActions}
        </div>

        <SidebarLayout sidebar={sidebar}>
          <div className="mr-tabs-wrapper">
            <TabContainer
              tabItems={tabItems}
              defaultTab="overview"
              ariaLabel="Service request detail"
              scrollOnChange={false}
            />
          </div>
        </SidebarLayout>
      </div>

      <SRAssignVendorModal
        isOpen={showAssignModal}
        currentVendorId={request.vendorVuid ?? undefined}
        vendorOptions={vendors}
        onClose={() => setShowAssignModal(false)}
        onSubmit={handleAssignVendor}
        isSubmitting={isActionPending}
      />
      <SRCompleteRequestModal
        isOpen={showCompleteModal}
        onClose={() => setShowCompleteModal(false)}
        onSubmit={handleMarkWorkDone}
        isSubmitting={isActionPending}
      />
      <SubmitInvoiceModal
        isOpen={showInvoiceModal}
        onClose={() => setShowInvoiceModal(false)}
        onSubmit={handleSubmitInvoice}
        isSubmitting={isActionPending}
        cuid={cuid}
        mruid={mruid}
        workOrder={request?.workOrder}
        existingAttachment={
          request?.invoice?.attachmentUrl
            ? { url: request.invoice.attachmentUrl }
            : null
        }
      />
      <SRCancelRequestModal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onSubmit={handleCancelRequest}
        isSubmitting={isActionPending}
      />
      {request && (
        <SRApproveInvoiceModal
          isOpen={showApproveModal}
          request={request}
          loading={isApprovingInvoice}
          onClose={() => setShowApproveModal(false)}
          onConfirm={async ({ isBillable }) => {
            try {
              await approveInvoice({ isBillable });
              setShowApproveModal(false);
            } catch {
              // onError in mutation handles the toast
            }
          }}
        />
      )}
      <SRRejectInvoiceModal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        onSubmit={handleRejectInvoice}
        isSubmitting={isActionPending}
      />
      <SRDeclineAssignmentModal
        isOpen={showDeclineModal}
        onClose={() => setShowDeclineModal(false)}
        onSubmit={handleDeclineAssignment}
        isSubmitting={isActionPending}
      />
      <SRAcceptAssignmentModal
        isOpen={showAcceptModal}
        onClose={() => setShowAcceptModal(false)}
        onSubmit={handleAcceptAssignment}
        isSubmitting={isActionPending}
      />
      <SRWorkOrderModal
        isOpen={showWorkOrderViewModal}
        workOrder={request?.workOrder ?? null}
        onClose={() => setShowWorkOrderViewModal(false)}
      />
      <SRPayVendorModal
        isOpen={showPayVendorModal}
        amountInCents={request?.invoice?.amountInCents}
        currency={request?.invoice?.currency}
        vendorName={request?.vendorName ?? undefined}
        isLoading={isPayingVendor}
        onClose={() => setShowPayVendorModal(false)}
        onConfirm={handlePayVendor}
      />
      <SRFinalizeCompletionModal
        isOpen={showFinalizeModal}
        onClose={() => setShowFinalizeModal(false)}
        onConfirm={handleConfirmFinalize}
        isLoading={isFinalizingCompletion}
        hasNoInvoice={!request?.invoice}
      />
    </div>
  );
}
