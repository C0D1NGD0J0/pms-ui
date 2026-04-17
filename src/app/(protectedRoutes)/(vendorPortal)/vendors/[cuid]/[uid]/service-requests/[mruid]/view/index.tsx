import React, { useMemo } from "react";
import { Timeline } from "@components/Timeline";
import { StatusBadge } from "@components/Badge";
import { PriorityBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { PageHeader } from "@components/PageElements";
import type { TimelineItem } from "@components/Timeline";
import { ModalFooter, Modal } from "@components/FormElements";
import type { StatusBadgeProps } from "@components/Badge/StatusBadge";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Button,
} from "@components/FormElements";
import type {
  SubmitWorkOrderPayload,
  MRWorkOrderLineItem,
  MaintenanceRequest,
  MRWorkOrderStatus,
  MRCategory,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

import {
  useWorkOrderForm,
  centsToDisplay,
  buildTimeline,
} from "../../hooks/useVendorServiceRequestDetailLogic";

const fmtDate = (d?: string | null) => formatDate(d, { displayFormat: "shortMonth" });

const STATUS_BADGE_MAP: Record<MRStatus, StatusBadgeProps["status"]> = {
  pending: "warning",
  open: "active",
  assigned: "pending",
  in_progress: "in-progress",
  completed: "completed",
  cancelled: "inactive",
};

const STATUS_LABEL: Record<MRStatus, string> = {
  pending: "Pending",
  open: "Open",
  assigned: "Assigned",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

const CATEGORY_LABEL: Record<MRCategory, string> = {
  plumbing: "Plumbing",
  electrical: "Electrical",
  hvac: "HVAC",
  appliance: "Appliance",
  structural: "Structural",
  cosmetic: "Cosmetic",
  pest_control: "Pest Control",
  landscaping: "Landscaping",
  general: "General",
  other: "Other",
};

const WO_STATUS_BADGE: Record<
  MRWorkOrderStatus,
  "warning" | "completed" | "inactive"
> = {
  pending_review: "warning",
  approved: "completed",
  rejected: "inactive",
};

const WO_STATUS_LABEL: Record<MRWorkOrderStatus, string> = {
  pending_review: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
};

interface VendorWorkOrderPanelProps {
  workOrder: MaintenanceRequest["workOrder"];
  onSubmit: (p: SubmitWorkOrderPayload) => void;
}

function VendorWorkOrderPanel({
  workOrder,
  onSubmit,
}: VendorWorkOrderPanelProps) {
  const {
    scope,
    setScope,
    estimatedCost,
    setEstimatedCost,
    notes,
    setNotes,
    lineItems,
    scopeValid,
    costValid,
    addLineItem,
    removeLineItem,
    updateLineItem,
    handleSubmit,
  } = useWorkOrderForm(onSubmit);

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
              <p className="mr-wo-scope__text">{workOrder.scope}</p>
            </div>
            <div className="info-grid">
              <div className="info-row">
                <span className="info-label">Estimated Cost</span>
                <span className="info-value info-value--highlight">
                  {centsToDisplay(workOrder.estimatedCostInCents)}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Submitted</span>
                <span className="info-value">
                  {fmtDate(workOrder.submittedAt)}
                </span>
              </div>
              {workOrder.reviewedAt && (
                <div className="info-row">
                  <span className="info-label">Reviewed</span>
                  <span className="info-value">
                    {fmtDate(workOrder.reviewedAt)}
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
                        <td>{centsToDisplay(item.unitPriceInCents)}</td>
                        <td>{centsToDisplay(item.amountInCents)}</td>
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
                          {centsToDisplay(workOrder.estimatedCostInCents)}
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
            {lineItems.map((item: MRWorkOrderLineItem, idx: number) => (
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
                  className="btn-sm btn-rounded btn-danger-outline"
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

interface VendorSRDetailViewProps {
  cuid: string;
  uid: string;
  backUrl: string;
  request: MaintenanceRequest | null;
  isLoading: boolean;
  canAccept: boolean;
  woStatus: string | undefined;
  showAcceptConfirm: boolean;
  setShowAcceptConfirm: (open: boolean) => void;
  submitWorkOrder: (p: SubmitWorkOrderPayload) => void;
  handleBack: () => void;
  handleAcceptConfirm: () => void;
}

export function VendorSRDetailView({
  cuid,
  uid,
  backUrl,
  request,
  isLoading,
  canAccept,
  woStatus,
  showAcceptConfirm,
  setShowAcceptConfirm,
  submitWorkOrder,
  handleBack,
  handleAcceptConfirm,
}: VendorSRDetailViewProps) {
  const timeline = useMemo<TimelineItem[]>(
    () => (request ? buildTimeline(request) : []),
    [request]
  );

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
            <i className="bx bx-error-circle empty-state__icon" />
            <p className="empty-state__title">Request not found</p>
            <p className="empty-state__description">
              This service request does not exist or you do not have access.
            </p>
            <Button
              label="Back to My Jobs"
              className="btn btn-primary"
              onClick={handleBack}
            />
          </div>
        </div>
      </div>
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

          <div className="mr-request-header__actions">
            {woStatus === "pending_review" && (
              <span className="mr-wo-pending-chip">
                <i className="bx bx-time-five" /> Work Order Under Review
              </span>
            )}
            {canAccept && (
              <Button
                label="Accept Assignment"
                className="btn btn-primary"
                icon={<i className="bx bx-check" />}
                onClick={() => setShowAcceptConfirm(true)}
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

        <div className="tsr-body">
          <div className="tsr-main">
            <div className="flex-row">
              <PanelsWrapper>
                <Panel variant="alt-2">
                  <PanelHeader header={{ title: "Request Details" }} />
                  <PanelContent>
                    <div className="mr-panel-body">
                      <p className="mr-description">
                        {request.description.text}
                      </p>
                      <div className="info-grid">
                        <div className="info-row">
                          <span className="info-label">Category</span>
                          <span className="info-value">
                            {CATEGORY_LABEL[request.category]}
                          </span>
                        </div>
                        {request.locationDescription && (
                          <div className="info-row">
                            <span className="info-label">Location</span>
                            <span className="info-value">
                              {request.locationDescription}
                            </span>
                          </div>
                        )}
                        <div className="info-row">
                          <span className="info-label">
                            Permission to Enter
                          </span>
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

            <div className="flex-row">
              <PanelsWrapper>
                <VendorWorkOrderPanel
                  workOrder={request.workOrder}
                  onSubmit={submitWorkOrder}
                />
              </PanelsWrapper>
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

        <Modal
          isOpen={showAcceptConfirm}
          onClose={() => setShowAcceptConfirm(false)}
          title="Accept Assignment"
          size="small"
        >
          <p className="modal-body-text">
            Confirm you are accepting this assignment. Status will move to In
            Progress.
          </p>
          <ModalFooter>
            <div className="mr-panel-actions">
              <Button
                label="Cancel"
                className="btn btn-outline"
                onClick={() => setShowAcceptConfirm(false)}
              />
              <Button
                label="Accept"
                className="btn btn-primary"
                onClick={handleAcceptConfirm}
              />
            </div>
          </ModalFooter>
        </Modal>
      </div>
    </div>
  );
}
