import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { Timeline } from "@components/Timeline";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import React, { ChangeEvent, useMemo } from "react";
import { PageHeader } from "@components/PageElements";
import type { TimelineItem } from "@components/Timeline";
import type { MediaItem } from "@components/ImageGallery";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { FormField, FormLabel, Select, Button, Modal } from "@components/FormElements";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import { SubmitInvoiceModal } from "@maintenanceRequest/[mruid]/components/SubmitInvoiceModal";
import { buildTimeline } from "@vendorsPortal/service-requests/hooks/useVendorServiceRequestDetailLogic";
import {
  SRDeclineAssignmentModal,
  SRCompleteRequestModal,
  SRAttachmentsPanel,
  SRWorkOrderPanel,
} from "@components/ServiceRequest";
import {
  MR_STATUS_BADGE_MAP as STATUS_BADGE_MAP,
  MR_CATEGORY_LABEL as CATEGORY_LABEL,
  MR_STATUS_LABEL as STATUS_LABEL,
} from "@utils/statusMaps";
import type {
  CompleteMaintenancePayload,
  DeclineAssignmentPayload,
  SubmitWorkOrderPayload,
  SubmitInvoicePayload,
  MaintenanceRequest,
  MRPriority,
} from "@interfaces/maintenanceRequest.interface";

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

interface VendorSRDetailViewProps {
  cuid: string;
  uid: string;
  mruid: string;
  backUrl: string;
  request: MaintenanceRequest | null;
  isLoading: boolean;
  mediaItems: MediaItem[];
  isActive: boolean;
  canAccept: boolean;
  canDecline: boolean;
  canMarkWorkDone: boolean;
  canSubmitInvoice: boolean;
  hasInvoice: boolean;
  woStatus: string | undefined;
  // Accept
  showAcceptConfirm: boolean;
  setShowAcceptConfirm: (open: boolean) => void;
  teamMemberOptions: { label: string; value: string }[];
  selectedTechUid: string;
  setSelectedTechUid: (v: string) => void;
  handleAcceptConfirm: () => void;
  isAccepting: boolean;
  // Decline
  showDeclineConfirm: boolean;
  setShowDeclineConfirm: (open: boolean) => void;
  handleDeclineConfirm: (payload: DeclineAssignmentPayload) => void;
  // Work order
  submitWorkOrder: (p: SubmitWorkOrderPayload) => void;
  isSubmittingWorkOrder: boolean;
  // Mark work done
  showCompleteModal: boolean;
  setShowCompleteModal: (open: boolean) => void;
  handleMarkWorkDone: (payload: CompleteMaintenancePayload) => void;
  // Submit invoice
  showInvoiceModal: boolean;
  setShowInvoiceModal: (open: boolean) => void;
  handleSubmitInvoice: (payload: SubmitInvoicePayload) => void;
  isSubmittingInvoice: boolean;
  // Navigation
  handleBack: () => void;
}

export function VendorSRDetailView({
  cuid,
  uid,
  mruid,
  backUrl,
  request,
  isLoading,
  mediaItems,
  isActive,
  canAccept,
  canDecline,
  canMarkWorkDone,
  canSubmitInvoice,
  hasInvoice,
  woStatus,
  showAcceptConfirm,
  setShowAcceptConfirm,
  teamMemberOptions,
  selectedTechUid,
  setSelectedTechUid,
  handleAcceptConfirm,
  isAccepting,
  showDeclineConfirm,
  setShowDeclineConfirm,
  handleDeclineConfirm,
  submitWorkOrder,
  isSubmittingWorkOrder,
  showCompleteModal,
  setShowCompleteModal,
  handleMarkWorkDone,
  showInvoiceModal,
  setShowInvoiceModal,
  handleSubmitInvoice,
  handleBack,
}: VendorSRDetailViewProps) {
  const timeline = useMemo<TimelineItem[]>(
    () => (request ? buildTimeline(request) : []),
    [request]
  );

  if (isLoading) {
    return <Loading description="Loading request..." size="regular" />;
  }

  if (!request) {
    return (
      <EmptyState
        type="error"
        title="Request not found"
        description="This service request does not exist or you do not have access."
        action={
          <Button
            label="Back to My Jobs"
            className="btn btn-primary"
            onClick={handleBack}
          />
        }
      />
    );
  }

  return (
    <div className="page-container">
      <div className="page mr-detail-page">
        <PageHeader
          title=""
          breadcrumbItems={[
            { title: "Dashboard", href: `/vendors/${cuid}/${uid}/dashboard` },
            { title: "Service Requests", href: backUrl },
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
              <PriorityBadge priority={request.priority.toLowerCase() as MRPriority}>
                {request.priority.charAt(0).toUpperCase() + request.priority.slice(1).toLowerCase()}
              </PriorityBadge>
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

          <div className="mr-request-header__actions">
            {woStatus === "pending_review" && (
              <span className="mr-wo-pending-chip">
                <i className="bx bx-time-five" /> Work Order Under Review
              </span>
            )}
            {canDecline && (
              <Button
                label="Decline"
                className="btn btn-outline-danger"
                icon={<i className="bx bx-x" />}
                onClick={() => setShowDeclineConfirm(true)}
              />
            )}
            {canAccept && (
              <Button
                label="Accept Assignment"
                className="btn btn-primary"
                icon={<i className="bx bx-check" />}
                onClick={() => setShowAcceptConfirm(true)}
              />
            )}
            {canSubmitInvoice && (
              <Button
                label="Submit Invoice"
                className="btn btn-outline"
                icon={<i className="bx bx-receipt" />}
                onClick={() => setShowInvoiceModal(true)}
              />
            )}
            {canMarkWorkDone && (
              <Button
                label="Mark Work Done"
                className="btn btn-primary"
                icon={<i className="bx bx-check-circle" />}
                onClick={() => setShowCompleteModal(true)}
              />
            )}
            <Button
              label="Back"
              className="btn btn-outline"
              icon={<i className="bx bx-arrow-back" />}
              onClick={handleBack}
            />
          </div>
        </div>

        {/* Status-aware banners */}
        {request.status === "in_progress" && woStatus === "approved" && (
          <Banner
            type="info"
            icon="bx-hard-hat"
            title="Work is in progress"
            description="Mark work as done when complete, or submit an invoice directly."
          />
        )}
        {request.status === "awaiting_invoice" && !hasInvoice && (
          <Banner
            type="warning"
            icon="bx-receipt"
            title="Work marked done — submit your invoice to get paid"
            actions={[
              {
                label: "Submit Invoice",
                onClick: () => setShowInvoiceModal(true),
                variant: "primary",
              },
            ]}
          />
        )}
        {request.status === "awaiting_invoice" && hasInvoice && (
          <Banner
            type="info"
            icon="bx-time-five"
            title="Invoice submitted and under review"
            description="The property manager will review your invoice shortly."
          />
        )}
        {request.status === "completed" && (
          <Banner
            type="success"
            icon="bx-check-circle"
            title="This service request is complete"
          />
        )}

        <div className="tsr-body">
          <div className="tsr-main">
            <div className="flex-row">
              <PanelsWrapper>
                <Panel variant="alt-2">
                  <PanelHeader header={{ title: "Request Details" }} />
                  <PanelContent>
                    <div className="mr-panel-body">
                      <p className="mr-description">
                        {typeof request.description === "object"
                          ? request.description.text
                          : request.description}
                      </p>
                      <div className="tsr-detail-grid">
                        <div className="tsr-detail-block">
                          <span className="tsr-detail-label">
                            <i className="bx bx-category" /> Category
                          </span>
                          <span className="tsr-detail-value">
                            {CATEGORY_LABEL[request.category]}
                          </span>
                        </div>
                        {request.locationDescription && (
                          <div className="tsr-detail-block">
                            <span className="tsr-detail-label">
                              <i className="bx bx-map-pin" /> Location
                            </span>
                            <span className="tsr-detail-value">
                              {request.locationDescription}
                            </span>
                          </div>
                        )}
                        <div className="tsr-detail-block">
                          <span className="tsr-detail-label">
                            <i className="bx bx-door-open" /> Entry Permission
                          </span>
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
                        </div>
                        <div className="tsr-detail-block">
                          <span className="tsr-detail-label">
                            <i className="bx bx-dog" /> Pets
                          </span>
                          <span
                            className={
                              request.hasPet ? "mr-pets-yes" : "mr-access-no"
                            }
                          >
                            {request.hasPet ? "Yes — please be aware" : "No"}
                          </span>
                        </div>
                        {request.scheduledDate && (
                          <div className="tsr-detail-block">
                            <span className="tsr-detail-label">
                              <i className="bx bx-calendar-check" /> Scheduled
                            </span>
                            <span className="tsr-detail-value">
                              {fmtDate(request.scheduledDate)}
                            </span>
                          </div>
                        )}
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

            <SRAttachmentsPanel mediaItems={mediaItems} panelVariant="alt-2" />

            <div className="flex-row">
              <SRWorkOrderPanel
                workOrder={request.workOrder}
                isActive={isActive}
                onSubmit={submitWorkOrder}
                isSubmitting={isSubmittingWorkOrder}
              />
            </div>
          </div>

          <div className="tsr-sidebar">
            <PanelsWrapper>
              <Panel variant="default">
                <PanelHeader header={{ title: "Progress" }} />
                <PanelContent>
                  <div className="mr-panel-body--compact">
                    <Timeline items={timeline} />
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        </div>

        {/* Accept Assignment Modal */}
        <Modal
          isOpen={showAcceptConfirm}
          onClose={() => setShowAcceptConfirm(false)}
          size="medium"
          destroyOnHidden
        >
          <Modal.Header
            title="Accept Assignment"
            onClose={() => setShowAcceptConfirm(false)}
          />
          <Modal.Content className="resource-form">
            <p className="modal-body-text">
              Confirm you are accepting this assignment. The request status will
              move to <strong>In Progress</strong>.
            </p>

            <div className="form-fields" style={{ minHeight: "12rem" }}>
              <FormField error={{ msg: "", touched: false }}>
                <FormLabel
                  htmlFor="tech-select"
                  label="Assign Team Member (optional)"
                />
                <Select
                  id="tech-select"
                  name="tech-select"
                  value={selectedTechUid}
                  placeholder="Select a team member..."
                  options={teamMemberOptions}
                  searchable
                  searchPlaceholder="Search team members..."
                  onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                    setSelectedTechUid(e.target.value)
                  }
                  disabled={isAccepting}
                />
              </FormField>
            </div>
          </Modal.Content>
          <Modal.Footer>
            <Button
              label="Cancel"
              className="btn btn-default"
              onClick={() => setShowAcceptConfirm(false)}
              disabled={isAccepting}
            />
            <Button
              label={isAccepting ? "Accepting..." : "Accept Assignment"}
              className="btn btn-primary"
              icon={<i className="bx bx-check" />}
              onClick={handleAcceptConfirm}
              loading={isAccepting}
              disabled={isAccepting}
            />
          </Modal.Footer>
        </Modal>

        {/* Decline Assignment Modal */}
        <SRDeclineAssignmentModal
          isOpen={showDeclineConfirm}
          onClose={() => setShowDeclineConfirm(false)}
          onSubmit={handleDeclineConfirm}
        />

        {/* Mark Work Done Modal */}
        <SRCompleteRequestModal
          isOpen={showCompleteModal}
          onClose={() => setShowCompleteModal(false)}
          onSubmit={handleMarkWorkDone}
          title="Mark Work as Done"
        />

        <SubmitInvoiceModal
          isOpen={showInvoiceModal}
          onClose={() => setShowInvoiceModal(false)}
          onSubmit={handleSubmitInvoice}
          cuid={cuid}
          mruid={mruid}
          workOrder={request?.workOrder}
        />
      </div>
    </div>
  );
}
