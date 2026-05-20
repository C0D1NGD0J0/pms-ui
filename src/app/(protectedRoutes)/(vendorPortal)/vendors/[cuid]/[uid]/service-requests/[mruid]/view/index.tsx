import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { Timeline } from "@components/Timeline";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { useTabsContext } from "@components/Tab/hook";
import { ImageGallery } from "@components/ImageGallery";
import type { MediaItem } from "@components/ImageGallery";
import { SidebarLayout } from "@components/SidebarLayout";
import type { InvoiceRow } from "@components/ServiceRequest";
import React, { ChangeEvent, useState, useMemo } from "react";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { TabContainer } from "@components/Tab/components/TabContainer";
import {
  FormField,
  FormLabel,
  Select,
  Button,
  Modal,
} from "@components/FormElements";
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
  SRInvoiceReadOnly,
  SRWorkOrderPanel,
  SRInvoiceTable,
} from "@components/ServiceRequest";
import {
  MR_AVAILABILITY_LABEL as AVAILABILITY_LABEL,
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
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRow | null>(
    null
  );
  const [requestedTab, setRequestedTab] = useState<string | undefined>(
    undefined
  );

  const timeline = useMemo(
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

  const sidebar = (
    <div className="mr-sidebar">
      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <i className="bx bx-buildings" /> Property
        </h4>
        <div className="mr-sidebar-info">
          {request.propertyUnit?.unitNumber && (
            <div className="mr-sidebar-info__item">
              <span className="mr-sidebar-info__label">Unit</span>
              <span className="mr-sidebar-info__value">
                {request.propertyUnit.unitNumber}
                {request.propertyUnit.puid && (
                  <span className="mr-sidebar-info__sub">
                    {" "}
                    · {request.propertyUnit.puid}
                  </span>
                )}
              </span>
            </div>
          )}
        </div>
      </div>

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
            className={`mr-access-row__value ${request.hasPet ? "mr-pets-yes" : "mr-access-no"}`}
          >
            {request.hasPet ? "Yes" : "No"}
          </span>
        </div>
        {(request.availabilityInfo?.options?.length ?? 0) > 0 && (
          <div className="mr-availability-chips">
            {request.availabilityInfo!.options.map((w) => (
              <span key={w} className="availability-chip selected display-only">
                {AVAILABILITY_LABEL[w as keyof typeof AVAILABILITY_LABEL] ?? w}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="sidebar-panel sidebar-timeline">
        <h4 className="sidebar-panel__header">
          <i className="bx bx-time-five" /> Timeline
        </h4>
        <Timeline items={timeline} ariaLabel="Request status history" />
      </div>
    </div>
  );

  const overviewTab = (
    <>
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Request Details" }} />
            <PanelContent>
              <div className="mr-panel-body">
                <div
                  className="mr-description"
                  dangerouslySetInnerHTML={{
                    __html:
                      typeof request.description === "object"
                        ? request.description.text
                        : request.description,
                  }}
                />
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
                        priority={request.priority.toLowerCase() as MRPriority}
                      />
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Status</span>
                    <span className="info-value">
                      <StatusBadge status={STATUS_BADGE_MAP[request.status]}>
                        {STATUS_LABEL[request.status]}
                      </StatusBadge>
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Submitted</span>
                    <span className="info-value">
                      {fmtDate(request.createdAt)}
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
                        {fmtDate(request.availabilityInfo.preferredDate)}
                      </span>
                    </div>
                  )}
                  {request.scheduledDate && (
                    <div className="info-row">
                      <span className="info-label">Scheduled Date</span>
                      <span className="info-value">
                        {fmtDate(request.scheduledDate)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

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
                      {fmtDate(request.assignedAt)}
                    </span>
                  </div>
                  {request.scheduledDate && (
                    <div className="info-row">
                      <span className="info-label">Scheduled Date</span>
                      <span className="info-value">
                        {fmtDate(request.scheduledDate)}
                      </span>
                    </div>
                  )}
                  {request.estimatedCost !== undefined && (
                    <div className="info-row">
                      <span className="info-label">Estimated Budget</span>
                      <span className="info-value info-value--highlight">
                        {request.estimatedCost}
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
                {request.status === "awaiting_invoice" && hasInvoice && (
                  <div className="mr-panel-actions">
                    <ViewInvoiceButton />
                    <StatusBadge status={STATUS_BADGE_MAP[request.status]}>
                      {STATUS_LABEL[request.status]}
                    </StatusBadge>
                  </div>
                )}
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>
    </>
  );

  const workOrderTab = (
    <div className="flex-row">
      <PanelsWrapper>
        {request.status === "assigned" && !request.workOrder ? (
          <Panel variant="alt-2">
            <PanelContent>
              <div className="mr-panel-body">
                <div className="empty-state">
                  <i className="bx bx-clipboard empty-state__icon" />
                  <p className="empty-state__title">
                    Assignment not yet accepted
                  </p>
                  <p className="empty-state__description">
                    Accept this assignment before submitting a work order.
                  </p>
                </div>
              </div>
            </PanelContent>
          </Panel>
        ) : (
          <SRWorkOrderPanel
            workOrder={request.workOrder}
            isActive={request.status === "in_progress"}
            onSubmit={submitWorkOrder}
            isSubmitting={isSubmittingWorkOrder}
          />
        )}
      </PanelsWrapper>
    </div>
  );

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

  const invoiceCount = request.invoice ? 1 : 0;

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
                  Submit an invoice once you have completed the work.
                </p>
                {canSubmitInvoice && (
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
  ) : selectedInvoice ? (
    <div className="flex-row">
      <SRInvoiceReadOnly
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />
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
    { id: "work-order", label: "Work Order", content: workOrderTab },
    {
      id: "media",
      label: `Media${mediaItems.length > 0 ? ` (${mediaItems.length})` : ""}`,
      content: mediaTab,
    },
    {
      id: "invoice",
      label: `Invoice${invoiceCount > 0 ? ` (${invoiceCount})` : ""}`,
      content: invoiceTab,
    },
  ];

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
              <PriorityBadge
                priority={request.priority.toLowerCase() as MRPriority}
              >
                {request.priority.charAt(0).toUpperCase() +
                  request.priority.slice(1).toLowerCase()}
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
            {request?.status === "in_progress" && !request?.workOrder && (
              <Button
                label="Add Work Order"
                className="btn btn-primary"
                icon={<i className="bx bx-file-plus" />}
                onClick={() => setRequestedTab("work-order")}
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

        <SidebarLayout sidebar={sidebar}>
          <div className="mr-tabs-wrapper">
            <TabContainer
              tabItems={tabItems}
              defaultTab="overview"
              requestedTab={requestedTab}
              ariaLabel="Service request detail"
              scrollOnChange={false}
            />
          </div>
        </SidebarLayout>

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
          existingAttachment={
            request?.invoice?.attachmentUrl
              ? { url: request.invoice.attachmentUrl }
              : null
          }
        />
      </div>
    </div>
  );
}
