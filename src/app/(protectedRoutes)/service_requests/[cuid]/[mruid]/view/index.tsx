import React, { useState } from "react";
import { Timeline } from "@components/Timeline";
import { StatusBadge } from "@components/Badge";
import { Modal } from "@components/FormElements";
import { PriorityBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { PageHeader } from "@components/PageElements";
import { useTabsContext } from "@components/Tab/hook";
import { formatCurrency } from "@utils/currencyMapper";
import { ImageGallery } from "@components/ImageGallery";
import { SidebarLayout } from "@components/SidebarLayout";
import type { MediaItem } from "@components/ImageGallery";
import { buildServiceRequestTimeline } from "@utils/timelineBuilders";
import { IUnifiedPermissions } from "@interfaces/permission.interface";
import { TabContainer } from "@components/Tab/components/TabContainer";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import { SubmitInvoiceModal } from "@maintenanceRequest/[mruid]/components/SubmitInvoiceModal";
import {
  CustomDropdown,
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Button,
} from "@components/FormElements";
import {
  MR_AVAILABILITY_LABEL as AVAILABILITY_LABEL,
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
  MRWorkOrderLineItem,
  MaintenanceRequest,
  MRWorkOrder,
  MRPriority,
} from "@interfaces/maintenanceRequest.interface";

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

const buildTimeline = (r: MaintenanceRequest) =>
  buildServiceRequestTimeline(r, "pm");

function getScopeText(scope: string | { text: string; html?: string }): string {
  return typeof scope === "object" ? scope.text : scope;
}

function ViewInvoiceButton() {
  const { setActiveTabId } = useTabsContext();
  return (
    <Button
      label="View Invoice"
      className="btn btn-outline btn-sm"
      icon={<i className="bx bx-receipt" />}
      onClick={() => setActiveTabId("invoice")}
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
  showWorkOrderViewModal: boolean;
  showWorkOrderReviewModal: boolean;
  setShowAssignModal: (v: boolean) => void;
  setShowAcceptModal: (v: boolean) => void;
  setShowDeclineModal: (v: boolean) => void;
  setShowCompleteModal: (v: boolean) => void;
  setShowInvoiceModal: (v: boolean) => void;
  setShowCancelModal: (v: boolean) => void;
  setShowRejectModal: (v: boolean) => void;
  setShowWorkOrderViewModal: (v: boolean) => void;
  setShowWorkOrderReviewModal: (v: boolean) => void;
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
  handleReviewWorkOrder: (p: ReviewWorkOrderPayload) => void;
  approveInvoice: () => void;
  reviewWorkOrder: (p: ReviewWorkOrderPayload) => void;
  submitWorkOrder: (p: SubmitWorkOrderPayload) => void;
  showPayVendorModal: boolean;
  setShowPayVendorModal: (v: boolean) => void;
  handlePayVendor: () => void;
  isPayingVendor: boolean;
  showFinalizeModal: boolean;
  setShowFinalizeModal: (v: boolean) => void;
  handleConfirmFinalize: () => void;
  isFinalizingCompletion: boolean;
}

// ── View ──────────────────────────────────────────────────────────────────────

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
  showWorkOrderViewModal,
  showWorkOrderReviewModal,
  setShowAssignModal,
  setShowAcceptModal,
  setShowDeclineModal,
  setShowCompleteModal,
  setShowInvoiceModal,
  setShowCancelModal,
  setShowRejectModal,
  setShowWorkOrderViewModal,
  setShowWorkOrderReviewModal,
  canEdit,
  handleEditRequest,
  handleAssignVendor,
  handleMarkWorkDone,
  handleFinalizeCompletion,
  handleSubmitInvoice,
  handleCancelRequest,
  handleRejectInvoice,
  handleDeclineAssignment,
  handleAcceptAssignment,
  handleReviewWorkOrder,
  approveInvoice,
  reviewWorkOrder,
  submitWorkOrder,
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
}: ServiceRequestDetailViewProps) {
  if (isLoading) {
    return (
      <div className="page-container">
        <div className="page">
          <div className="empty-state">
            <p className="empty-state__description">Loading request…</p>
          </div>
        </div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="page-container">
        <div className="page">
          <div className="empty-state">
            <i className="bx bx-error-circle empty-state__icon"></i>
            <p className="empty-state__title">Request not found</p>
            <p className="empty-state__description">
              This service request does not exist or you do not have access.
            </p>
            <Button
              label="Back to Service Requests"
              className="btn btn-primary"
              onClick={() => window.history.back()}
            />
          </div>
        </div>
      </div>
    );
  }

  // ── Header actions ────────────────────────────────────────────────────────

  const headerActions = (
    <div className="mr-request-header__actions">
      {canEdit && (
        <Button
          label="Edit Request"
          className="btn btn-outline"
          icon={<i className="bx bx-edit" />}
          onClick={handleEditRequest}
        />
      )}
      {permissions.isManagerOrAbove && request.status === "open" && (
        <Button
          label="Assign Vendor"
          className="btn btn-primary"
          icon={<i className="bx bx-user-plus" />}
          onClick={() => setShowAssignModal(true)}
        />
      )}
      {permissions.isManagerOrAbove && request.status === "assigned" && (
        <Button
          label="Reassign"
          className="btn btn-outline"
          icon={<i className="bx bx-transfer" />}
          onClick={() => setShowAssignModal(true)}
        />
      )}
      {permissions.isManagerOrAbove && request.status === "in_progress" && (
        <Button
          label="Mark Work Done"
          className="btn btn-primary"
          icon={<i className="bx bx-check-double" />}
          onClick={() => setShowCompleteModal(true)}
        />
      )}
      {permissions.isManagerOrAbove &&
        request.status === "awaiting_invoice" &&
        (request.invoice?.status === "pending" ? (
          <div className="finalize-blocked">
            <Button
              label="Finalize & Complete"
              className="btn btn-success"
              icon={<i className="bx bx-check-circle" />}
              disabled
            />
            <span className="finalize-blocked__hint">
              <i className="bx bx-error-circle" /> Review the pending invoice
              before finalizing.
            </span>
          </div>
        ) : (
          <Button
            label="Finalize & Complete"
            className="btn btn-success"
            icon={<i className="bx bx-check-circle" />}
            onClick={handleFinalizeCompletion}
          />
        ))}
      {permissions.isManagerOrAbove &&
        request.invoice?.status === "pending" && (
          <>
            <Button
              label="Approve Invoice"
              className="btn btn-primary"
              icon={<i className="bx bx-check" />}
              onClick={approveInvoice}
            />
            <Button
              label="Reject Invoice"
              className="btn btn-outline"
              icon={<i className="bx bx-x" />}
              onClick={() => setShowRejectModal(true)}
            />
          </>
        )}
      {permissions.isManagerOrAbove &&
        request.workOrder?.status === "pending_review" && (
          <>
            <Button
              label="Approve Work Order"
              className="btn btn-primary"
              icon={<i className="bx bx-check-shield" />}
              onClick={() => reviewWorkOrder({ action: "approve" })}
            />
            <Button
              label="Reject Work Order"
              className="btn btn-outline-danger"
              icon={<i className="bx bx-x" />}
              onClick={() => setShowWorkOrderReviewModal(true)}
            />
          </>
        )}
      {permissions.isVendor && request.status === "assigned" && (
        <>
          {request.workOrder?.status === "pending_review" && (
            <span className="mr-wo-pending-chip">
              <i className="bx bx-time-five" /> Work Order Under Review
            </span>
          )}
          <Button
            label="Accept"
            className="btn btn-primary"
            icon={<i className="bx bx-check" />}
            disabled={
              request.workOrder?.status === "pending_review" ||
              request.workOrder?.status === "rejected"
            }
            onClick={() => setShowAcceptModal(true)}
          />
          <Button
            label="Decline"
            className="btn btn-outline-danger"
            icon={<i className="bx bx-x" />}
            onClick={() => setShowDeclineModal(true)}
          />
        </>
      )}
      {permissions.isVendor && request.status === "in_progress" && (
        <>
          <Button
            label="Mark Work Done"
            className="btn btn-primary"
            icon={<i className="bx bx-check-double" />}
            onClick={() => setShowCompleteModal(true)}
          />
          <Button
            label="Submit Invoice"
            className="btn btn-outline"
            icon={<i className="bx bx-receipt" />}
            onClick={() => setShowInvoiceModal(true)}
          />
        </>
      )}
      {isActive &&
        (permissions.isManagerOrAbove ||
          (permissions.isTenant &&
            ["pending", "open"].includes(request.status))) && (
          <Button
            label="Cancel"
            className="btn btn-outline-danger"
            icon={<i className="bx bx-x-circle" />}
            onClick={() => setShowCancelModal(true)}
          />
        )}
    </div>
  );

  // ── Sidebar ───────────────────────────────────────────────────────────────

  const sidebar = (
    <div className="mr-sidebar">
      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <i className="bx bx-buildings" /> Property
        </h4>
        <div className="mr-sidebar-info">
          {request.propertyAddress && (
            <div className="mr-sidebar-info__item">
              <span className="mr-sidebar-info__label">Address</span>
              <span className="mr-sidebar-info__value">
                {request.propertyAddress}
              </span>
            </div>
          )}
          {request.propertyUnitId && (
            <div className="mr-sidebar-info__item">
              <span className="mr-sidebar-info__label">Unit</span>
              <span className="mr-sidebar-info__value">
                {request.propertyUnitId}
              </span>
            </div>
          )}
          {request.locationDescription && (
            <div className="mr-sidebar-info__item">
              <span className="mr-sidebar-info__label">Location</span>
              <span className="mr-sidebar-info__value">
                {request.locationDescription}
              </span>
            </div>
          )}
        </div>
      </div>

      {permissions.isManagerOrAbove && request.tenantName && (
        <div className="sidebar-panel">
          <h4 className="sidebar-panel__header">
            <i className="bx bx-user" /> Tenant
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

      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <i className="bx bx-lock-alt" /> Access
        </h4>
        <div className="mr-access-row">
          <span className="mr-access-row__label">Permission to Enter</span>
          <span
            className={`mr-access-row__value ${request.permissionToEnter ? "mr-access-yes" : "mr-access-no"}`}
          >
            {request.permissionToEnter ? "✓ Granted" : "✗ Not granted"}
          </span>
        </div>
        <div className="mr-access-row">
          <span className="mr-access-row__label">Pets on Premises</span>
          <span
            className={`mr-access-row__value ${request.hasPets ? "mr-pets-yes" : "mr-access-no"}`}
          >
            {request.hasPets ? "Yes" : "No"}
          </span>
        </div>
        {(request.availabilityInfo?.options?.length ?? 0) > 0 && (
          <div className="mr-availability-chips">
            {request.availabilityInfo!.options.map((w) => (
              <span key={w} className="availability-chip selected display-only">
                {AVAILABILITY_LABEL[w]}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <i className="bx bx-time-five" /> Timeline
        </h4>
        <Timeline
          items={buildTimeline(request)}
          ariaLabel="Request status history"
        />
      </div>
    </div>
  );

  // ── Tab: Overview ─────────────────────────────────────────────────────────

  const overviewTab = (
    <>
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Request Details" }} />
            <PanelContent>
              <div className="mr-panel-body">
                <p className="mr-description">{request.description.text}</p>
                <div className="info-grid">
                  <div className="info-row">
                    <span className="info-label">Category</span>
                    <span className="info-value">
                      {CATEGORY_LABEL[request.category]}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Priority</span>
                    <span className="info-value">
                      <PriorityBadge
                        priority={request.priority as MRPriority}
                      />
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Status</span>
                    <span className="info-value">
                      {request.status === "awaiting_invoice" &&
                      request.invoice?.status === "approved" ? (
                        <StatusBadge status="completed">
                          Invoice Approved
                        </StatusBadge>
                      ) : (
                        <StatusBadge status={STATUS_BADGE_MAP[request.status]}>
                          {STATUS_LABEL[request.status]}
                        </StatusBadge>
                      )}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Submitted</span>
                    <span className="info-value">
                      {formatDate(request.createdAt, {
                        displayFormat: "shortMonth",
                      })}
                    </span>
                  </div>
                  {request.locationDescription && (
                    <div className="info-row">
                      <span className="info-label">Location in Unit</span>
                      <span className="info-value">
                        {request.locationDescription}
                      </span>
                    </div>
                  )}
                  {request.availabilityInfo?.preferredDate && (
                    <div className="info-row">
                      <span className="info-label">Preferred Date</span>
                      <span className="info-value">
                        {formatDate(request.availabilityInfo.preferredDate, {
                          displayFormat: "shortMonth",
                        })}
                      </span>
                    </div>
                  )}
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
                      <span className="info-label">Estimated Cost</span>
                      <span className="info-value info-value--highlight">
                        {formatCurrency(request.estimatedCost)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

      {!permissions.isVendor &&
        (request.vendorId || (permissions.isManagerOrAbove && isActive)) && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: "Assignment" }} />
                <PanelContent>
                  <div className="mr-panel-body">
                    {permissions.isManagerOrAbove &&
                      !request.vendorId &&
                      request.aiAnalysis?.suggestedVendorId && (
                        <div className="mr-ai-triage">
                          <i className="bx bx-brain mr-ai-triage__icon" />
                          <div className="mr-ai-triage__body">
                            <p className="mr-ai-triage__label">AI Suggestion</p>
                            <p className="mr-ai-triage__vendor">
                              {vendors.find(
                                (v) =>
                                  v.value === request.aiAnalysis!.suggestedVendorId
                              )?.label ?? request.aiAnalysis.suggestedVendorId}
                              {request.aiAnalysis.confidence != null && (
                                <> &middot; {Math.round(request.aiAnalysis.confidence * 100)}% confident</>
                              )}
                            </p>
                            {request.aiAnalysis.reasoning && (
                              <p className="mr-ai-triage__reasoning">
                                {request.aiAnalysis.reasoning}
                              </p>
                            )}
                          </div>
                          <div className="mr-ai-triage__actions">
                            <Button
                              label="Accept"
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
                        </div>
                      )}
                    {request.vendorId ? (
                      <>
                        <div className="mr-person-card">
                          <div className="mr-person-card__avatar">
                            <i className="bx bx-wrench" />
                          </div>
                          <div className="mr-person-card__info">
                            <p className="mr-person-card__name">
                              {request.vendorName ?? request.vendorId}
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
                              status={STATUS_BADGE_MAP[request.status] ?? "inactive"}
                            >
                              {STATUS_LABEL[request.status] ?? request.status}
                            </StatusBadge>
                          )}
                        </div>
                        {request.assignedTechnician && (
                          <div className="mr-technician-card">
                            <div className="mr-technician-card__header">
                              <i className="bx bx-hard-hat" />
                              <span>Technician on Site</span>
                            </div>
                            <div className="mr-technician-card__body">
                              <p className="mr-technician-card__name">
                                {request.assignedTechnician.name}
                              </p>
                              {request.assignedTechnician.phone && (
                                <p className="mr-technician-card__detail">
                                  <i className="bx bx-phone" />{" "}
                                  {request.assignedTechnician.phone}
                                </p>
                              )}
                              {request.assignedTechnician.email && (
                                <p className="mr-technician-card__detail">
                                  <i className="bx bx-envelope" />{" "}
                                  {request.assignedTechnician.email}
                                </p>
                              )}
                            </div>
                          </div>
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
                                icon={<i className="bx bx-clipboard" />}
                                onClick={() => setShowWorkOrderViewModal(true)}
                              />
                              <StatusBadge
                                status={WO_STATUS_BADGE[request.workOrder.status]}
                              >
                                {WO_STATUS_LABEL[request.workOrder.status]}
                              </StatusBadge>
                            </div>
                          )}
                      </>
                    ) : (
                      <div className="mr-unassigned-prompt">
                        <div className="mr-unassigned-prompt__icon">
                          <i className="bx bx-user-x" />
                        </div>
                        <div className="mr-unassigned-prompt__content">
                          <p className="mr-unassigned-prompt__title">
                            No vendor assigned yet
                          </p>
                          <p className="mr-unassigned-prompt__desc">
                            Assign a vendor to get this request in progress.
                          </p>
                        </div>
                        {request.status === "open" && (
                          <Button
                            label="Assign Vendor"
                            className="btn btn-primary btn-sm"
                            icon={<i className="bx bx-user-plus" />}
                            onClick={() => setShowAssignModal(true)}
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
                          {formatCurrency(request.estimatedCost)}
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
                            request.hasPets ? "mr-pets-yes" : "mr-access-no"
                          }
                        >
                          {request.hasPets ? "Yes — please be aware" : "No"}
                        </span>
                      </span>
                    </div>
                  </div>
                  {request.assignedTechnician && (
                    <div className="mr-technician-card">
                      <div className="mr-technician-card__header">
                        <i className="bx bx-hard-hat" />
                        <span>Assigned Technician</span>
                      </div>
                      <div className="mr-technician-card__body">
                        <p className="mr-technician-card__name">
                          {request.assignedTechnician.name}
                        </p>
                        {request.assignedTechnician.phone && (
                          <p className="mr-technician-card__detail">
                            <i className="bx bx-phone" />{" "}
                            {request.assignedTechnician.phone}
                          </p>
                        )}
                        {request.assignedTechnician.email && (
                          <p className="mr-technician-card__detail">
                            <i className="bx bx-envelope" />{" "}
                            {request.assignedTechnician.email}
                          </p>
                        )}
                      </div>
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
            <VendorWorkOrderPanel
              workOrder={request.workOrder}
              onSubmit={(payload) => submitWorkOrder(payload)}
            />
          </PanelsWrapper>
        </div>
      )}

      {!permissions.isTenant &&
        !permissions.isVendor &&
        request.workOrder &&
        request.invoice?.status !== "approved" && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader
                headerTitleComponent={
                  <div className="mr-panel-header-row">
                    <h4>Work Order</h4>
                    <StatusBadge
                      status={WO_STATUS_BADGE[request.workOrder.status]}
                    >
                      {WO_STATUS_LABEL[request.workOrder.status]}
                    </StatusBadge>
                  </div>
                }
              />
              <PanelContent>
                <div className="mr-panel-body">
                  <div className="mr-wo-scope">
                    <p className="mr-wo-scope__label">Scope of Work</p>
                    <p className="mr-wo-scope__text">
                      {getScopeText(request.workOrder.scope)}
                    </p>
                  </div>
                  <div className="info-grid">
                    <div className="info-row">
                      <span className="info-label">Estimated Cost</span>
                      <span className="info-value info-value--highlight">
                        {formatCurrency(request.workOrder.estimatedCostInCents)}
                      </span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Submitted</span>
                      <span className="info-value">
                        {formatDate(request.workOrder.submittedAt, {
                          displayFormat: "shortMonth",
                        })}
                      </span>
                    </div>
                    {request.workOrder.reviewedAt && (
                      <div className="info-row">
                        <span className="info-label">Reviewed</span>
                        <span className="info-value">
                          {formatDate(request.workOrder.reviewedAt, {
                            displayFormat: "shortMonth",
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                  {request.workOrder.notes && (
                    <p className="mr-invoice-note">{request.workOrder.notes}</p>
                  )}
                  {request.workOrder.rejectionReason && (
                    <div className="mr-completion-note mr-completion-note--warning">
                      <p>
                        <strong>Rejection reason:</strong>{" "}
                        {request.workOrder.rejectionReason}
                      </p>
                    </div>
                  )}
                  {(request.workOrder.lineItems?.length ?? 0) > 0 && (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Description</th>
                            <th>Qty</th>
                            <th>Unit Price</th>
                            <th>Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {request.workOrder.lineItems!.map((item, idx) => (
                            <tr key={idx}>
                              <td>{item.description}</td>
                              <td>{item.quantity}</td>
                              <td>{formatCurrency(item.unitPriceInCents)}</td>
                              <td>{formatCurrency(item.amountInCents)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr>
                            <td colSpan={3}>
                              <strong>Estimated Total</strong>
                            </td>
                            <td>
                              <strong>
                                {formatCurrency(
                                  request.workOrder.estimatedCostInCents
                                )}
                              </strong>
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                  {permissions.isManagerOrAbove &&
                    request.workOrder.status === "pending_review" && (
                      <div className="mr-panel-actions">
                        <Button
                          label="Approve Work Order"
                          className="btn btn-primary"
                          icon={<i className="bx bx-check-shield" />}
                          onClick={() => reviewWorkOrder({ action: "approve" })}
                        />
                        <Button
                          label="Reject Work Order"
                          className="btn btn-outline-danger"
                          icon={<i className="bx bx-x" />}
                          onClick={() => setShowWorkOrderReviewModal(true)}
                        />
                      </div>
                    )}
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}

      {!permissions.isTenant &&
        !permissions.isVendor &&
        (request.workOrderHistory?.length ?? 0) > 0 && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader
                  header={{
                    title: `Work Order Revisions (${request.workOrderHistory!.length})`,
                  }}
                />
                <PanelContent>
                  <div className="mr-panel-body">
                    {request.workOrderHistory!.map((wo, idx) => (
                      <WorkOrderHistoryItem
                        key={idx}
                        revision={idx + 1}
                        workOrder={wo}
                      />
                    ))}
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        )}

      {(request.completionNotes?.length ?? 0) > 0 && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Completion Notes" }} />
              <PanelContent>
                <div className="mr-panel-body">
                  {request.completionNotes!.map((note) => (
                    <div
                      key={note._id ?? note.createdAt}
                      className="mr-completion-note"
                    >
                      <p>{note.note}</p>
                      <small>
                        {note.author} ·{" "}
                        {formatDate(note.createdAt, {
                          displayFormat: "shortMonth",
                        })}
                      </small>
                    </div>
                  ))}
                  {request.actualCost !== undefined && (
                    <div className="info-grid">
                      <div className="info-row">
                        <span className="info-label">Actual Cost</span>
                        <span className="info-value info-value--highlight">
                          {formatCurrency(request.actualCost)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}
    </>
  );

  // ── Tab: Media ────────────────────────────────────────────────────────────

  const mediaTab = (
    <div className="flex-row">
      <PanelsWrapper>
        <Panel variant="alt-2">
          <PanelHeader
            header={{
              title:
                mediaItems.length > 0
                  ? `Attachments (${mediaItems.length})`
                  : "Attachments",
            }}
          />
          <PanelContent>
            {mediaItems.length > 0 ? (
              <div className="mr-panel-body--compact">
                <ImageGallery mediaItems={mediaItems} layout="grid" />
              </div>
            ) : (
              <div className="mr-panel-body">
                <div className="empty-state">
                  <i className="bx bx-image empty-state__icon" />
                  <p className="empty-state__title">No attachments</p>
                  <p className="empty-state__description">
                    No photos or videos were submitted with this request.
                  </p>
                </div>
              </div>
            )}
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    </div>
  );

  // ── Tab: Invoice ──────────────────────────────────────────────────────────

  const invoiceTab = !request.invoice ? (
    <div className="flex-row">
      <PanelsWrapper>
        <Panel variant="alt-2">
          <PanelContent>
            <div className="mr-panel-body">
              <div className="empty-state">
                <i className="bx bx-receipt empty-state__icon" />
                <p className="empty-state__title">No invoice yet</p>
                <p className="empty-state__description">
                  {permissions.isVendor
                    ? "Submit an invoice once you have completed the work."
                    : "The assigned vendor has not submitted an invoice yet."}
                </p>
                {permissions.isVendor && request.status === "in_progress" && (
                  <Button
                    label="Submit Invoice"
                    className="btn btn-primary"
                    icon={<i className="bx bx-receipt" />}
                    onClick={() => setShowInvoiceModal(true)}
                  />
                )}
              </div>
            </div>
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    </div>
  ) : (
    <>
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Invoice Summary" }} />
            <PanelContent>
              <div className="mr-panel-body">
                <div className="info-grid">
                  <div className="info-row">
                    <span className="info-label">Status</span>
                    <span className="info-value">
                      <StatusBadge
                        status={
                          request.invoice.status === "approved"
                            ? "completed"
                            : request.invoice.status === "rejected"
                              ? "inactive"
                              : "warning"
                        }
                      >
                        {request.invoice.status.charAt(0).toUpperCase() +
                          request.invoice.status.slice(1)}
                      </StatusBadge>
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Total Amount</span>
                    <span className="info-value info-value--highlight">
                      {formatCurrency(
                        request.invoice.amountInCents,
                        request.invoice.currency
                      )}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Submitted</span>
                    <span className="info-value">
                      {formatDate(request.invoice.submittedAt, {
                        displayFormat: "shortMonth",
                      })}
                    </span>
                  </div>
                  {request.invoice.source && (
                    <div className="info-row">
                      <span className="info-label">Source</span>
                      <span className="info-value mr-capitalize">
                        {request.invoice.source}
                      </span>
                    </div>
                  )}
                </div>
                {request.invoice.description && (
                  <p className="mr-invoice-note">
                    {request.invoice.description}
                  </p>
                )}
                {request.invoice.rejectionReason && (
                  <div className="mr-completion-note mr-completion-note--warning">
                    <p>
                      <strong>Rejection reason:</strong>{" "}
                      {request.invoice.rejectionReason}
                    </p>
                    <small>
                      Reviewed{" "}
                      {formatDate(request.invoice.reviewedAt, {
                        displayFormat: "shortMonth",
                      })}
                    </small>
                  </div>
                )}
                {permissions.isManagerOrAbove &&
                  request.invoice.status === "pending" && (
                    <div className="mr-panel-actions">
                      <Button
                        label="Approve Invoice"
                        className="btn btn-primary"
                        icon={<i className="bx bx-check" />}
                        onClick={approveInvoice}
                      />
                      <Button
                        label="Reject Invoice"
                        className="btn btn-outline-danger"
                        icon={<i className="bx bx-x" />}
                        onClick={() => setShowRejectModal(true)}
                      />
                    </div>
                  )}
                {permissions.isManagerOrAbove &&
                  request.invoice.status === "approved" && (
                    <div className="info-row">
                      <span className="info-label">Vendor Payout</span>
                      <span className="info-value">
                        {request.invoice.vendorPayoutStatus === "paid" ? (
                          <StatusBadge status="completed">Paid</StatusBadge>
                        ) : (
                          <StatusBadge status="warning">Pending</StatusBadge>
                        )}
                      </span>
                    </div>
                  )}
                {(request.invoice.lineItems?.length ?? 0) > 0 && (
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Description</th>
                          <th>Qty</th>
                          <th>Unit Price</th>
                          <th>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {request.invoice.lineItems!.map((item, idx) => (
                          <tr key={idx}>
                            <td>{item.description}</td>
                            <td>{item.quantity}</td>
                            <td>
                              {formatCurrency(
                                item.unitPriceInCents,
                                request.invoice!.currency
                              )}
                            </td>
                            <td>
                              {formatCurrency(
                                item.amountInCents,
                                request.invoice!.currency
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan={3}>
                            <strong>Total</strong>
                          </td>
                          <td>
                            <strong>
                              {formatCurrency(
                                request.invoice.amountInCents,
                                request.invoice.currency
                              )}
                            </strong>
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
                {permissions.isManagerOrAbove &&
                  request.invoice.status === "approved" &&
                  request.invoice.vendorPayoutStatus !== "paid" &&
                  request.invoice.tenantPaymentStatus === "paid" && (
                    <div className="mr-panel-actions">
                      <Button
                        label="Pay Vendor"
                        className="btn btn-primary"
                        icon={<i className="bx bx-transfer" />}
                        onClick={() => setShowPayVendorModal(true)}
                      />
                    </div>
                  )}
                {permissions.isManagerOrAbove &&
                  request.invoice.status === "approved" &&
                  request.invoice.vendorPayoutStatus !== "paid" &&
                  request.invoice.tenantPaymentStatus !== "paid" && (
                    <div className="mr-invoice-note">
                      <i className="bx bx-info-circle" /> Awaiting tenant
                      payment before vendor can be paid.
                    </div>
                  )}
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>
    </>
  );

  const tabItems = [
    { id: "overview", label: "Overview", content: overviewTab },
    {
      id: "media",
      label: `Media${mediaItems.length > 0 ? ` (${mediaItems.length})` : ""}`,
      content: mediaTab,
    },
    ...(!permissions.isTenant
      ? [{ id: "invoice", label: "Invoice", content: invoiceTab }]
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
                {STATUS_LABEL[request.status]}
              </StatusBadge>
              <PriorityBadge priority={request.priority as MRPriority} />
            </h1>
            <div className="mr-request-header__meta">
              <span className="mr-ref-chip-dark">{request.mruid}</span>
              <span className="mr-dot-sep" />
              <i className="bx bx-category" />
              {CATEGORY_LABEL[request.category]}
              {request.propertyAddress && (
                <>
                  <span className="mr-dot-sep" />
                  <i className="bx bx-map" />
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

      <AssignVendorModal
        isOpen={showAssignModal}
        currentVendorId={request.vendorId}
        vendorOptions={vendors}
        onClose={() => setShowAssignModal(false)}
        onSubmit={handleAssignVendor}
      />
      <CompleteRequestModal
        isOpen={showCompleteModal}
        onClose={() => setShowCompleteModal(false)}
        onSubmit={handleMarkWorkDone}
      />
      <SubmitInvoiceModal
        isOpen={showInvoiceModal}
        onClose={() => setShowInvoiceModal(false)}
        onSubmit={handleSubmitInvoice}
        cuid={cuid}
        mruid={mruid}
        workOrder={request?.workOrder}
      />
      <CancelRequestModal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onSubmit={handleCancelRequest}
      />
      <RejectInvoiceModal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        onSubmit={handleRejectInvoice}
      />
      <DeclineAssignmentModal
        isOpen={showDeclineModal}
        onClose={() => setShowDeclineModal(false)}
        onSubmit={handleDeclineAssignment}
      />
      <AcceptAssignmentModal
        isOpen={showAcceptModal}
        onClose={() => setShowAcceptModal(false)}
        onSubmit={handleAcceptAssignment}
      />
      <ViewWorkOrderModal
        isOpen={showWorkOrderViewModal}
        workOrder={request?.workOrder}
        onClose={() => setShowWorkOrderViewModal(false)}
      />
      <ReviewWorkOrderModal
        isOpen={showWorkOrderReviewModal}
        onClose={() => setShowWorkOrderReviewModal(false)}
        onSubmit={handleReviewWorkOrder}
      />
      <PayVendorModal
        isOpen={showPayVendorModal}
        amountInCents={request?.invoice?.amountInCents}
        currency={request?.invoice?.currency}
        vendorName={request?.vendorName ?? undefined}
        isLoading={isPayingVendor}
        onClose={() => setShowPayVendorModal(false)}
        onConfirm={handlePayVendor}
      />
      <FinalizeCompletionModal
        isOpen={showFinalizeModal}
        onClose={() => setShowFinalizeModal(false)}
        onConfirm={handleConfirmFinalize}
        isLoading={isFinalizingCompletion}
        hasNoInvoice={!request?.invoice}
      />
    </div>
  );
}

// ── Local modal components ─────────────────────────────────────────────────────

function AssignVendorModal({
  isOpen,
  currentVendorId,
  vendorOptions,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  currentVendorId?: string;
  vendorOptions: { value: string; label: string }[];
  onClose: () => void;
  onSubmit: (p: AssignVendorPayload) => void;
}) {
  const [vendorId, setVendorId] = useState(currentVendorId ?? "");
  const [scheduledDate, setScheduledDate] = useState<string | null>(null);
  const [estimatedCost, setEstimatedCost] = useState("");

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium" destroyOnHidden>
      <Modal.Header title="Assign Vendor" onClose={onClose} />
      <Modal.Content>
        <FormField>
          <FormLabel htmlFor="av-vendor" label="Vendor" required />
          <CustomDropdown
            id="av-vendor"
            options={vendorOptions}
            value={vendorId}
            onChange={setVendorId}
            placeholder="Select a vendor"
          />
        </FormField>
        <FormField>
          <FormLabel htmlFor="av-date" label="Scheduled Date" />
          <DatePicker
            id="av-date"
            name="av-date"
            value={scheduledDate}
            onChange={setScheduledDate}
            placeholder="Select date (optional)"
            disablePastDates
          />
        </FormField>
        <FormField>
          <FormLabel htmlFor="av-cost" label="Estimated Cost ($)" />
          <FormInput
            id="av-cost"
            name="av-cost"
            type="number"
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
            placeholder="0.00"
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button label="Cancel" className="btn btn-outline" onClick={onClose} />
        <Button
          label="Assign"
          className="btn btn-primary"
          disabled={!vendorId}
          onClick={() => {
            if (!vendorId) return;
            onSubmit({
              vendorId,
              scheduledDate: scheduledDate ?? undefined,
              estimatedCost: estimatedCost
                ? parseFloat(estimatedCost)
                : undefined,
            });
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}

function CompleteRequestModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: CompleteMaintenancePayload) => void;
}) {
  const [notes, setNotes] = useState("");
  const [actualCost, setActualCost] = useState("");
  const notesValid = notes.trim().length >= 10;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium" destroyOnHidden>
      <Modal.Header title="Mark Request Complete" onClose={onClose} />
      <Modal.Content>
        <FormField>
          <FormLabel htmlFor="cr-notes" label="Completion Notes" required />
          <TextArea
            id="cr-notes"
            name="cr-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Describe the work completed, materials used, and any follow-up needed…"
            rows={5}
            className={notes.length > 0 && !notesValid ? "input-error" : ""}
          />
          {notes.length > 0 && !notesValid && (
            <span className="sr-field-error">
              Notes must be at least 10 characters
            </span>
          )}
        </FormField>
        <FormField>
          <FormLabel htmlFor="cr-cost" label="Actual Cost ($)" />
          <FormInput
            id="cr-cost"
            name="cr-cost"
            type="number"
            value={actualCost}
            onChange={(e) => setActualCost(e.target.value)}
            placeholder="0.00"
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button label="Cancel" className="btn btn-outline" onClick={onClose} />
        <Button
          label="Mark Complete"
          className="btn btn-primary"
          disabled={!notesValid}
          onClick={() => {
            if (!notesValid) return;
            onSubmit({
              completionNotes: notes.trim(),
              actualCost: actualCost ? parseFloat(actualCost) : undefined,
            });
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}

function CancelRequestModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: CancelMaintenancePayload) => void;
}) {
  const [reason, setReason] = useState("");

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title="Cancel Request" onClose={onClose} />
      <Modal.Content>
        <p className="mr-modal-warning">
          Are you sure you want to cancel this service request? This action
          cannot be undone.
        </p>
        <FormField>
          <FormLabel htmlFor="cancel-reason" label="Reason (optional)" />
          <TextArea
            id="cancel-reason"
            name="cancel-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Briefly explain why you are cancelling…"
            rows={3}
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Keep Request"
          className="btn btn-outline"
          onClick={onClose}
        />
        <Button
          label="Cancel Request"
          className="btn btn-danger"
          onClick={() => {
            onSubmit({ reason: reason.trim() || undefined });
            setReason("");
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}

function RejectInvoiceModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: RejectInvoicePayload) => void;
}) {
  const [reason, setReason] = useState("");
  const isValid = reason.trim().length >= 5;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title="Reject Invoice" onClose={onClose} />
      <Modal.Content>
        <FormField>
          <FormLabel
            htmlFor="reject-reason"
            label="Rejection Reason"
            required
          />
          <TextArea
            id="reject-reason"
            name="reject-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why this invoice is being rejected…"
            rows={4}
            className={reason.length > 0 && !isValid ? "input-error" : ""}
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button label="Cancel" className="btn btn-outline" onClick={onClose} />
        <Button
          label="Reject Invoice"
          className="btn btn-danger"
          disabled={!isValid}
          onClick={() => {
            onSubmit({ rejectionReason: reason.trim() });
            setReason("");
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}

function DeclineAssignmentModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: DeclineAssignmentPayload) => void;
}) {
  const [reason, setReason] = useState("");

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title="Decline Assignment" onClose={onClose} />
      <Modal.Content>
        <p className="mr-modal-warning">
          Are you sure you want to decline this assignment? The request will
          return to unassigned.
        </p>
        <FormField>
          <FormLabel htmlFor="decline-reason" label="Reason (optional)" />
          <TextArea
            id="decline-reason"
            name="decline-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Briefly explain why you are declining…"
            rows={3}
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Keep Assignment"
          className="btn btn-outline"
          onClick={onClose}
        />
        <Button
          label="Decline Assignment"
          className="btn btn-danger"
          onClick={() => {
            onSubmit({ reason: reason.trim() || undefined });
            setReason("");
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}

function AcceptAssignmentModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: AcceptAssignmentPayload) => void;
}) {
  const [techName, setTechName] = useState("");
  const [techPhone, setTechPhone] = useState("");
  const [techEmail, setTechEmail] = useState("");

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium" destroyOnHidden>
      <Modal.Header title="Accept Assignment" onClose={onClose} />
      <Modal.Content>
        <p className="mr-modal-info">
          Confirm you are accepting this assignment. Optionally name the
          technician who will perform the work on site.
        </p>
        <fieldset className="mr-fieldset">
          <legend className="mr-fieldset__legend">
            <i className="bx bx-hard-hat" /> Technician (optional)
          </legend>
          <FormField>
            <FormLabel htmlFor="tech-name" label="Full Name" />
            <FormInput
              id="tech-name"
              name="tech-name"
              type="text"
              value={techName}
              onChange={(e) => setTechName(e.target.value)}
              placeholder="e.g. Ray Hollis"
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="tech-phone" label="Phone" />
            <FormInput
              id="tech-phone"
              name="tech-phone"
              type="tel"
              value={techPhone}
              onChange={(e) => setTechPhone(e.target.value)}
              placeholder="e.g. 416-555-0182"
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="tech-email" label="Email" />
            <FormInput
              id="tech-email"
              name="tech-email"
              type="email"
              value={techEmail}
              onChange={(e) => setTechEmail(e.target.value)}
              placeholder="e.g. tech@vendor.com"
            />
          </FormField>
        </fieldset>
      </Modal.Content>
      <Modal.Footer>
        <Button label="Cancel" className="btn btn-outline" onClick={onClose} />
        <Button
          label="Accept Assignment"
          className="btn btn-primary"
          onClick={() => {
            onSubmit({
              action: "accept",
              technician: techName.trim()
                ? {
                    name: techName.trim(),
                    phone: techPhone.trim() || undefined,
                    email: techEmail.trim() || undefined,
                  }
                : undefined,
            });
            setTechName("");
            setTechPhone("");
            setTechEmail("");
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}

function WorkOrderHistoryItem({
  revision,
  workOrder,
}: {
  revision: number;
  workOrder: MRWorkOrder;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mr-wo-history-item">
      <button
        className="mr-wo-history-item__header"
        type="button"
        onClick={() => setExpanded((v) => !v)}
      >
        <span className="mr-wo-history-item__title">
          <i className="bx bx-git-branch" /> Revision {revision}
        </span>
        <span className="mr-wo-history-item__meta">
          <StatusBadge status={WO_STATUS_BADGE[workOrder.status]}>
            {WO_STATUS_LABEL[workOrder.status]}
          </StatusBadge>
          <span className="mr-wo-history-item__date">
            {formatDate(workOrder.submittedAt, { displayFormat: "shortMonth" })}
          </span>
        </span>
        <i
          className={`bx ${expanded ? "bx-chevron-up" : "bx-chevron-down"} mr-wo-history-item__chevron`}
        />
      </button>

      {expanded && (
        <div className="mr-wo-history-item__body">
          <div className="mr-wo-scope">
            <p className="mr-wo-scope__label">Scope of Work</p>
            <p className="mr-wo-scope__text">{getScopeText(workOrder.scope)}</p>
          </div>
          <div className="info-grid">
            <div className="info-row">
              <span className="info-label">Estimated Cost</span>
              <span className="info-value info-value--highlight">
                {formatCurrency(workOrder.estimatedCostInCents)}
              </span>
            </div>
            <div className="info-row">
              <span className="info-label">Submitted</span>
              <span className="info-value">
                {formatDate(workOrder.submittedAt, {
                  displayFormat: "shortMonth",
                })}
              </span>
            </div>
            {workOrder.reviewedAt && (
              <div className="info-row">
                <span className="info-label">Reviewed</span>
                <span className="info-value">
                  {formatDate(workOrder.reviewedAt, {
                    displayFormat: "shortMonth",
                  })}
                </span>
              </div>
            )}
          </div>
          {workOrder.rejectionReason && (
            <div className="mr-completion-note mr-completion-note--warning">
              <p>
                <strong>Rejection reason:</strong> {workOrder.rejectionReason}
              </p>
            </div>
          )}
          {(workOrder.lineItems?.length ?? 0) > 0 && (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {workOrder.lineItems!.map((item, idx) => (
                    <tr key={idx}>
                      <td>{item.description}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.unitPriceInCents)}</td>
                      <td>{formatCurrency(item.amountInCents)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3}>
                      <strong>Estimated Total</strong>
                    </td>
                    <td>
                      <strong>
                        {formatCurrency(workOrder.estimatedCostInCents)}
                      </strong>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function VendorWorkOrderPanel({
  workOrder,
  onSubmit,
}: {
  workOrder: MaintenanceRequest["workOrder"];
  onSubmit: (p: SubmitWorkOrderPayload) => void;
}) {
  const [scope, setScope] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [notes, setNotes] = useState("");
  const [lineItems, setLineItems] = useState<MRWorkOrderLineItem[]>([
    { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
  ]);

  const scopeValid = scope.trim().length >= 10;
  const costValid = parseFloat(estimatedCost) > 0;

  const addLineItem = () =>
    setLineItems((prev) => [
      ...prev,
      { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
    ]);

  const removeLineItem = (idx: number) =>
    setLineItems((prev) => prev.filter((_, i) => i !== idx));

  const updateLineItem = (
    idx: number,
    field: keyof MRWorkOrderLineItem,
    value: string
  ) => {
    setLineItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = {
          ...item,
          [field]: field === "description" ? value : parseFloat(value) || 0,
        };
        updated.amountInCents = Math.round(
          updated.quantity * updated.unitPriceInCents
        );
        return updated;
      })
    );
  };

  const handleSubmit = () => {
    if (!scopeValid || !costValid) return;
    onSubmit({
      scope: scope.trim(),
      estimatedCostInCents: Math.round(parseFloat(estimatedCost) * 100),
      notes: notes.trim() || undefined,
      lineItems: lineItems.filter((l) => l.description),
    });
    setScope("");
    setEstimatedCost("");
    setNotes("");
    setLineItems([
      { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
    ]);
  };

  if (workOrder && workOrder.status !== "rejected") {
    return (
      <Panel variant="alt-2">
        <PanelHeader
          headerTitleComponent={
            <div className="mr-panel-header-row">
              <h4>Work Order</h4>
              <StatusBadge status={WO_STATUS_BADGE[workOrder.status]}>
                {WO_STATUS_LABEL[workOrder.status]}
              </StatusBadge>
            </div>
          }
        />
        <PanelContent>
          <div className="mr-panel-body">
            <div className="mr-wo-scope">
              <p className="mr-wo-scope__label">Scope of Work</p>
              <p className="mr-wo-scope__text">
                {getScopeText(workOrder.scope)}
              </p>
            </div>
            <div className="info-grid">
              <div className="info-row">
                <span className="info-label">Estimated Cost</span>
                <span className="info-value info-value--highlight">
                  {formatCurrency(workOrder.estimatedCostInCents)}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Submitted</span>
                <span className="info-value">
                  {formatDate(workOrder.submittedAt, {
                    displayFormat: "shortMonth",
                  })}
                </span>
              </div>
              {workOrder.reviewedAt && (
                <div className="info-row">
                  <span className="info-label">Reviewed</span>
                  <span className="info-value">
                    {formatDate(workOrder.reviewedAt, {
                      displayFormat: "shortMonth",
                    })}
                  </span>
                </div>
              )}
            </div>
            {workOrder.notes && (
              <p className="mr-invoice-note">{workOrder.notes}</p>
            )}
            {(workOrder.lineItems?.length ?? 0) > 0 && (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Qty</th>
                      <th>Unit Price</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workOrder.lineItems!.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.description}</td>
                        <td>{item.quantity}</td>
                        <td>{formatCurrency(item.unitPriceInCents)}</td>
                        <td>{formatCurrency(item.amountInCents)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={3}>
                        <strong>Estimated Total</strong>
                      </td>
                      <td>
                        <strong>
                          {formatCurrency(workOrder.estimatedCostInCents)}
                        </strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
            {workOrder.status === "pending_review" && (
              <p className="mr-modal-info">
                <i className="bx bx-info-circle" /> Your work order is awaiting
                PM review. You will be able to accept the assignment once it is
                approved.
              </p>
            )}
          </div>
        </PanelContent>
      </Panel>
    );
  }

  const isResubmit = workOrder?.status === "rejected";
  return (
    <Panel variant="alt-2">
      <PanelHeader
        header={{ title: isResubmit ? "Resubmit Work Order" : "Work Order" }}
      />
      <PanelContent>
        <div className="mr-panel-body">
          {isResubmit && workOrder?.rejectionReason && (
            <div className="mr-completion-note mr-completion-note--warning">
              <p>
                <strong>Rejection reason:</strong> {workOrder.rejectionReason}
              </p>
            </div>
          )}
          {!isResubmit && (
            <p className="mr-modal-info">
              Optionally submit a work order for PM approval before accepting
              this assignment. Include scope, estimated cost, and any line
              items.
            </p>
          )}
          <FormField>
            <FormLabel htmlFor="wo-scope" label="Scope of Work" required />
            <TextArea
              id="wo-scope"
              name="wo-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              placeholder="Describe the work to be performed, materials needed, and estimated time…"
              rows={5}
              className={scope.length > 0 && !scopeValid ? "input-error" : ""}
            />
            {scope.length > 0 && !scopeValid && (
              <span className="sr-field-error">
                Scope must be at least 10 characters
              </span>
            )}
          </FormField>
          <FormField>
            <FormLabel htmlFor="wo-cost" label="Estimated Cost ($)" required />
            <FormInput
              id="wo-cost"
              name="wo-cost"
              type="number"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              placeholder="0.00"
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="wo-notes" label="Additional Notes (optional)" />
            <TextArea
              id="wo-notes"
              name="wo-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any scheduling notes, access requirements, etc."
              rows={3}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="wo-lines" label="Line Items (optional)" />
            {lineItems.map((item, idx) => (
              <div key={idx} className="mr-line-item-row">
                <FormInput
                  id={`wo-line-desc-${idx}`}
                  name={`wo-line-desc-${idx}`}
                  type="text"
                  value={item.description}
                  onChange={(e) =>
                    updateLineItem(idx, "description", e.target.value)
                  }
                  placeholder="Description"
                />
                <FormInput
                  id={`wo-line-qty-${idx}`}
                  name={`wo-line-qty-${idx}`}
                  type="number"
                  value={String(item.quantity)}
                  onChange={(e) =>
                    updateLineItem(idx, "quantity", e.target.value)
                  }
                  placeholder="Qty"
                />
                <FormInput
                  id={`wo-line-price-${idx}`}
                  name={`wo-line-price-${idx}`}
                  type="number"
                  value={String(item.unitPriceInCents / 100)}
                  onChange={(e) =>
                    updateLineItem(
                      idx,
                      "unitPriceInCents",
                      String(parseFloat(e.target.value) * 100)
                    )
                  }
                  placeholder="Unit $"
                />
                <Button
                  label=""
                  className="btn-sm btn-rounded btn-outline-danger"
                  icon={<i className="bx bx-x" />}
                  onClick={() => removeLineItem(idx)}
                />
              </div>
            ))}
            <Button
              label="Add Line Item"
              className="btn btn-outline btn-sm"
              icon={<i className="bx bx-plus" />}
              onClick={addLineItem}
            />
          </FormField>
          <div className="mr-panel-actions">
            <Button
              label={isResubmit ? "Resubmit Work Order" : "Submit Work Order"}
              className="btn btn-primary"
              icon={<i className="bx bx-send" />}
              disabled={!scopeValid || !costValid}
              onClick={handleSubmit}
            />
          </div>
        </div>
      </PanelContent>
    </Panel>
  );
}

function ViewWorkOrderModal({
  isOpen,
  workOrder,
  onClose,
}: {
  isOpen: boolean;
  workOrder: MaintenanceRequest["workOrder"] | undefined;
  onClose: () => void;
}) {
  if (!workOrder) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="large" destroyOnHidden>
      <Modal.Header title="Work Order Details" onClose={onClose} />
      <Modal.Content>
        <div className="mr-panel-header-row" style={{ marginBottom: "1rem" }}>
          <StatusBadge status={WO_STATUS_BADGE[workOrder.status]}>
            {WO_STATUS_LABEL[workOrder.status]}
          </StatusBadge>
        </div>
        <div className="mr-wo-scope">
          <p className="mr-wo-scope__label">Scope of Work</p>
          <p className="mr-wo-scope__text">{getScopeText(workOrder.scope)}</p>
        </div>
        <div className="info-grid">
          <div className="info-row">
            <span className="info-label">Estimated Cost</span>
            <span className="info-value info-value--highlight">
              {formatCurrency(workOrder.estimatedCostInCents)}
            </span>
          </div>
          <div className="info-row">
            <span className="info-label">Submitted</span>
            <span className="info-value">
              {formatDate(workOrder.submittedAt, {
                displayFormat: "shortMonth",
              })}
            </span>
          </div>
          {workOrder.reviewedAt && (
            <div className="info-row">
              <span className="info-label">Reviewed</span>
              <span className="info-value">
                {formatDate(workOrder.reviewedAt, {
                  displayFormat: "shortMonth",
                })}
              </span>
            </div>
          )}
        </div>
        {workOrder.notes && (
          <p className="mr-invoice-note">{workOrder.notes}</p>
        )}
        {(workOrder.lineItems?.length ?? 0) > 0 && (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Qty</th>
                  <th>Unit Price</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {workOrder.lineItems!.map((item, idx) => (
                  <tr key={idx}>
                    <td>{item.description}</td>
                    <td>{item.quantity}</td>
                    <td>{formatCurrency(item.unitPriceInCents)}</td>
                    <td>{formatCurrency(item.amountInCents)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}>
                    <strong>Estimated Total</strong>
                  </td>
                  <td>
                    <strong>
                      {formatCurrency(workOrder.estimatedCostInCents)}
                    </strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Modal.Content>
      <Modal.Footer>
        <Button label="Close" className="btn btn-outline" onClick={onClose} />
      </Modal.Footer>
    </Modal>
  );
}

function ReviewWorkOrderModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: ReviewWorkOrderPayload) => void;
}) {
  const [reason, setReason] = useState("");
  const isValid = reason.trim().length >= 5;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title="Reject Work Order" onClose={onClose} />
      <Modal.Content>
        <FormField>
          <FormLabel
            htmlFor="wo-reject-reason"
            label="Rejection Reason"
            required
          />
          <TextArea
            id="wo-reject-reason"
            name="wo-reject-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why this work order is being rejected…"
            rows={4}
            className={reason.length > 0 && !isValid ? "input-error" : ""}
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button label="Cancel" className="btn btn-outline" onClick={onClose} />
        <Button
          label="Reject Work Order"
          className="btn btn-danger"
          disabled={!isValid}
          onClick={() => {
            onSubmit({ action: "reject", rejectionReason: reason.trim() });
            setReason("");
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}

function PayVendorModal({
  isOpen,
  amountInCents,
  currency,
  vendorName,
  isLoading,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  amountInCents?: number;
  currency?: string;
  vendorName?: string;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title="Pay Vendor" onClose={onClose} />
      <Modal.Content>
        <p>
          Transfer{" "}
          <strong>
            {amountInCents != null
              ? formatCurrency(amountInCents, currency ?? "usd")
              : "—"}
          </strong>{" "}
          to <strong>{vendorName ?? "the assigned vendor"}</strong>?
        </p>
        <p className="mr-invoice-note">
          This will initiate a Stripe transfer from your Connect account to the
          vendor&apos;s payout account. The action cannot be undone.
        </p>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={onClose}
          disabled={isLoading}
        />
        <Button
          label={isLoading ? "Processing…" : "Confirm & Pay"}
          className="btn btn-primary"
          icon={<i className="bx bx-transfer" />}
          disabled={isLoading}
          onClick={onConfirm}
        />
      </Modal.Footer>
    </Modal>
  );
}

function FinalizeCompletionModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  hasNoInvoice,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
  hasNoInvoice: boolean;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium" destroyOnHidden>
      <Modal.Header title="Finalize &amp; Complete Request" onClose={onClose} />
      <Modal.Content>
        <p>Completing this request will:</p>
        <ul>
          <li>Notify the tenant and assigned vendor by email</li>
          <li>Mark this service request as officially closed</li>
        </ul>
        {hasNoInvoice && (
          <div className="alert alert-warning" style={{ marginTop: "0.75rem" }}>
            <i className="bx bx-info-circle" /> No invoice was submitted for
            this request. The billing cycle will remain open until an invoice is
            reviewed separately.
          </div>
        )}
        <p style={{ marginTop: "0.75rem" }}>Are you sure you want to proceed?</p>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={onClose}
          disabled={isLoading}
        />
        <Button
          label="Yes, Complete Request"
          className="btn btn-success"
          onClick={onConfirm}
          loading={isLoading}
        />
      </Modal.Footer>
    </Modal>
  );
}
