import { Icon } from "@components/Icon";
import { ROLES } from "@utils/constants";
import { Banner } from "@components/Banner";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { useTabsContext } from "@components/Tab/hook";
import type { MediaItem } from "@components/ImageGallery";
import { SidebarLayout } from "@components/SidebarLayout";
import React, { ChangeEvent, useState, useMemo } from "react";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { TabContainer } from "@components/Tab/components/TabContainer";
import type { WorkOrderRow, InvoiceRow } from "@components/ServiceRequest";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import { SubmitInvoiceModal } from "@maintenanceRequest/[mruid]/components/SubmitInvoiceModal";
import {
  FormField,
  FormLabel,
  Select,
  Button,
  Modal,
} from "@components/FormElements";
import { buildTimeline } from "@vendorsPortal/service-requests/hooks/useVendorServiceRequestDetailLogic";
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
import {
  SRDeclineAssignmentModal,
  SRCompleteRequestModal,
  SRRequestDetailsPanel,
  SRWorkOrderReadOnly,
  SRAttachmentsPanel,
  SRInvoiceReadOnly,
  SRTechnicianCard,
  SRWorkOrderTable,
  SRWorkOrderPanel,
  SRPropertyPanel,
  SRTimelinePanel,
  SRInvoiceTable,
  SRAccessPanel,
} from "@components/ServiceRequest";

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
  isPlanReadOnly: boolean;
  canAccept: boolean;
  canDecline: boolean;
  canAbandon: boolean;
  canMarkWorkDone: boolean;
  canSubmitInvoice: boolean;
  canManageWO: boolean;
  canManageInvoice: boolean;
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
  isDeclining: boolean;
  // Abandon (after WO rejection)
  handleAbandon: () => void;
  isAbandoning: boolean;
  // Work order
  submitWorkOrder: (p: SubmitWorkOrderPayload) => void;
  isSubmittingWorkOrder: boolean;
  // Mark work done
  showCompleteModal: boolean;
  setShowCompleteModal: (open: boolean) => void;
  handleMarkWorkDone: (payload: CompleteMaintenancePayload) => void;
  isMarkingWorkDone: boolean;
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
      icon={<Icon name="bx-receipt" />}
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
  isPlanReadOnly,
  canAccept,
  canDecline,
  canAbandon,
  canMarkWorkDone,
  canSubmitInvoice,
  canManageWO,
  canManageInvoice,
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
  isDeclining,
  handleAbandon,
  isAbandoning,
  submitWorkOrder,
  isSubmittingWorkOrder,
  showCompleteModal,
  setShowCompleteModal,
  handleMarkWorkDone,
  isMarkingWorkDone,
  showInvoiceModal,
  setShowInvoiceModal,
  handleSubmitInvoice,
  isSubmittingInvoice,
  handleBack,
}: VendorSRDetailViewProps) {
  const t = useTranslations("vendorPortal.serviceRequests");
  const tPlan = useTranslations("vendorPortal.planReadOnly");
  const isActionPending =
    isAccepting ||
    isDeclining ||
    isAbandoning ||
    isSubmittingWorkOrder ||
    isMarkingWorkDone ||
    isSubmittingInvoice;

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRow | null>(
    null
  );
  const [selectedWorkOrder, setSelectedWorkOrder] =
    useState<WorkOrderRow | null>(null);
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
      <SRPropertyPanel propertyUnit={request.propertyUnit} />
      <SRAccessPanel
        permissionToEnter={request.permissionToEnter}
        hasPet={request.hasPet ?? false}
        availabilityInfo={request.availabilityInfo}
      />
      <SRTimelinePanel items={timeline} />
    </div>
  );

  const overviewTab = (
    <>
      <div className="flex-row">
        <SRRequestDetailsPanel request={request} userRole={ROLES.VENDOR} />
      </div>

      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: t("yourAssignment") }} />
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
                </div>
                {request.assignedTechnician && (
                  <SRTechnicianCard
                    technician={request.assignedTechnician}
                    headerLabel="Assigned Technician"
                  />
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

  const woCount =
    (request.workOrder ? 1 : 0) + (request.workOrderHistory?.length ?? 0);

  // Vendor can submit/resubmit when in_progress, no WO or WO rejected,
  // AND they have write access (primary vendor or the assigned technician).
  const vendorCanSubmitWO =
    canManageWO &&
    request.status === "in_progress" &&
    (!request.workOrder || request.workOrder.status === "rejected");

  const workOrderTab = selectedWorkOrder ? (
    <div className="flex-row">
      <SRWorkOrderReadOnly
        currency={request.currency ?? undefined}
        workOrder={selectedWorkOrder}
        onClose={() => setSelectedWorkOrder(null)}
      />
    </div>
  ) : vendorCanSubmitWO ? (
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
            leaseEndDate={request.leaseEndDate}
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
  ) : request.status === "assigned" && !request.workOrder ? (
    <EmptyState
      icon={<Icon name="bx-clipboard" />}
      title="Assignment not yet accepted"
      description="Accept this assignment before submitting a work order."
    />
  ) : (
    <div className="flex-row">
      <SRWorkOrderTable request={request} onView={setSelectedWorkOrder} />
    </div>
  );

  const mediaTab = <SRAttachmentsPanel mediaItems={mediaItems} />;

  const invoiceCount = request.invoice ? 1 : 0;

  const invoiceTab = !request.invoice ? (
    <EmptyState
      icon={<Icon name="bx-receipt" />}
      title="No invoice yet"
      description="Submit an invoice once you have completed the work."
      action={
        canManageInvoice && canSubmitInvoice ? (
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
    { id: "overview", label: t("overview"), content: overviewTab },
    {
      id: "work-order",
      label: `${t("workOrder")}${woCount > 0 ? ` (${woCount})` : ""}`,
      content: workOrderTab,
    },
    {
      id: "media",
      label: `${t("media")}${mediaItems.length > 0 ? ` (${mediaItems.length})` : ""}`,
      content: mediaTab,
    },
    {
      id: "invoice",
      label: `${t("invoice")}${invoiceCount > 0 ? ` (${invoiceCount})` : ""}`,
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
            { title: t("title"), href: backUrl },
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

          <div className="mr-request-header__actions">
            {woStatus === "pending_review" && (
              <span className="mr-wo-pending-chip">
                <Icon name="bx-time-five" /> Work Order Under Review
              </span>
            )}
            {canDecline && (
              <Button
                label="Decline"
                className="btn btn-outline-danger"
                icon={<Icon name="bx-x" />}
                onClick={() => setShowDeclineConfirm(true)}
                disabled={isActionPending}
              />
            )}
            {canAccept && (
              <Button
                label="Accept Assignment"
                className="btn btn-primary"
                icon={<Icon name="bx-check" />}
                onClick={() => setShowAcceptConfirm(true)}
                disabled={isActionPending}
              />
            )}
            {canManageWO &&
              request?.status === "in_progress" &&
              !request?.workOrder && (
                <Button
                  label="Add Work Order"
                  className="btn btn-primary"
                  icon={<Icon name="bx-file-plus" />}
                  onClick={() => setRequestedTab("work-order")}
                  disabled={isActionPending}
                />
              )}
            {canManageInvoice && canSubmitInvoice && (
              <Button
                label={t("submitInvoice")}
                className="btn btn-outline"
                icon={<Icon name="bx-receipt" />}
                onClick={() => setShowInvoiceModal(true)}
                disabled={isActionPending}
              />
            )}
            {canMarkWorkDone && (
              <Button
                label="Mark Work Done"
                className="btn btn-primary"
                icon={<Icon name="bx-check-circle" />}
                onClick={() => setShowCompleteModal(true)}
                disabled={isActionPending}
              />
            )}
            {canAbandon && (
              <Button
                label={t("releaseAssignment")}
                className="btn btn-outline-danger"
                icon={<Icon name="bx-log-out" />}
                loading={isAbandoning}
                disabled={isActionPending}
                onClick={handleAbandon}
              />
            )}
            <Button
              label="Back"
              className="btn btn-outline"
              icon={<Icon name="bx-arrow-back" />}
              onClick={handleBack}
            />
          </div>
        </div>

        {isPlanReadOnly && (
          <Banner
            type="info"
            icon="bx-info-circle"
            title={tPlan("title")}
            description={tPlan("description")}
          />
        )}

        {/* Status-aware banners */}
        {woStatus === "rejected" && (
          <Banner
            type="warning"
            icon="bx-x-circle"
            title="Work order rejected"
            description="The property manager has rejected your work order. You can resubmit a revised work order below, or release this assignment back to the PM for reassignment."
            actions={[
              {
                label: t("releaseAssignment"),
                onClick: handleAbandon,
                variant: "secondary",
              },
            ]}
          />
        )}
        {request.status === "in_progress" && woStatus === "approved" && (
          <Banner
            type="success"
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
            actions={
              canManageInvoice
                ? [
                    {
                      label: t("submitInvoice"),
                      onClick: () => setShowInvoiceModal(true),
                      variant: "primary",
                    },
                  ]
                : undefined
            }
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
              icon={<Icon name="bx-check" />}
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
          isSubmitting={isDeclining}
        />

        {/* Mark Work Done Modal */}
        <SRCompleteRequestModal
          isOpen={showCompleteModal}
          onClose={() => setShowCompleteModal(false)}
          onSubmit={handleMarkWorkDone}
          isSubmitting={isMarkingWorkDone}
          title="Mark Work as Done"
        />

        <SubmitInvoiceModal
          isOpen={showInvoiceModal}
          onClose={() => setShowInvoiceModal(false)}
          onSubmit={handleSubmitInvoice}
          isSubmitting={isSubmittingInvoice}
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
