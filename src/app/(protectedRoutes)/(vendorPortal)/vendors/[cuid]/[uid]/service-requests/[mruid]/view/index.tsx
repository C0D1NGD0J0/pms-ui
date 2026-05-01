import { Table } from "@components/Table";
import { Loading } from "@components/Loading";
import { InfoGrid } from "@components/InfoGrid";
import { Timeline } from "@components/Timeline";
import { formatDate } from "@utils/dateFormatter";
import React, { ChangeEvent, useMemo } from "react";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { ImageGallery } from "@components/ImageGallery";
import type { TimelineItem } from "@components/Timeline";
import type { MediaItem } from "@components/ImageGallery";
import { PriorityBadge, StatusBadge } from "@components/Badge";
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
  Modal,
} from "@components/FormElements";
import type {
  SubmitWorkOrderPayload,
  MRWorkOrderLineItem,
  MaintenanceRequest,
  MRPriority,
} from "@interfaces/maintenanceRequest.interface";
import {
  MR_STATUS_BADGE_MAP as STATUS_BADGE_MAP,
  MR_CATEGORY_LABEL as CATEGORY_LABEL,
  MR_STATUS_LABEL as STATUS_LABEL,
  WO_STATUS_BADGE,
  WO_STATUS_LABEL,
} from "@utils/statusMaps";

import {
  useWorkOrderForm,
  centsToDisplay,
  buildTimeline,
} from "../../hooks/useVendorServiceRequestDetailLogic";

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

interface VendorWorkOrderPanelProps {
  workOrder: MaintenanceRequest["workOrder"];
  onSubmit: (p: SubmitWorkOrderPayload) => void;
  isSubmitting: boolean;
}

function VendorWorkOrderPanel({
  workOrder,
  onSubmit,
  isSubmitting,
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
            <InfoGrid
              items={[
                {
                  label: "Estimated Cost",
                  value: centsToDisplay(workOrder.estimatedCostInCents),
                  highlight: true,
                },
                {
                  label: "Submitted",
                  value: fmtDate(workOrder.submittedAt),
                },
                ...(workOrder.reviewedAt
                  ? [
                      {
                        label: "Reviewed",
                        value: fmtDate(workOrder.reviewedAt),
                      },
                    ]
                  : []),
              ]}
            />
            {workOrder.notes && (
              <p className="mr-invoice-note">{workOrder.notes}</p>
            )}
            {(workOrder.lineItems?.length ?? 0) > 0 && (
              <Table<MRWorkOrderLineItem>
                columns={[
                  { title: "Description", dataIndex: "description" },
                  { title: "Qty", dataIndex: "quantity" },
                  {
                    title: "Unit Price",
                    dataIndex: "unitPriceInCents",
                    render: (v: number) => centsToDisplay(v),
                  },
                  {
                    title: "Amount",
                    dataIndex: "amountInCents",
                    render: (v: number) => centsToDisplay(v),
                  },
                ]}
                dataSource={workOrder.lineItems!}
                rowKey="description"
                tableVariant="alt-2"
                emptyText="No line items"
              />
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
              disabled={isSubmitting}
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
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setEstimatedCost(e.target.value)
              }
              placeholder="0.00"
              disabled={isSubmitting}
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
              disabled={isSubmitting}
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
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    updateLineItem(idx, "description", e.target.value)
                  }
                  placeholder="Description"
                  disabled={isSubmitting}
                />
                <FormInput
                  id={`wo-line-qty-${idx}`}
                  name={`wo-line-qty-${idx}`}
                  type="number"
                  value={String(item.quantity)}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    updateLineItem(idx, "quantity", e.target.value)
                  }
                  placeholder="Qty"
                  disabled={isSubmitting}
                />
                <FormInput
                  id={`wo-line-price-${idx}`}
                  name={`wo-line-price-${idx}`}
                  type="number"
                  value={String(item.unitPriceInCents / 100)}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    updateLineItem(
                      idx,
                      "unitPriceInCents",
                      String(parseFloat(e.target.value) * 100)
                    )
                  }
                  placeholder="Unit $"
                  disabled={isSubmitting}
                />
                <Button
                  label=""
                  className="btn-sm btn-rounded btn-outline-danger"
                  icon={<i className="bx bx-x" />}
                  onClick={() => removeLineItem(idx)}
                  disabled={isSubmitting}
                />
              </div>
            ))}
            <Button
              label="Add Line Item"
              className="btn btn-outline btn-sm"
              icon={<i className="bx bx-plus" />}
              onClick={addLineItem}
              disabled={isSubmitting}
            />
          </FormField>
          <div className="mr-panel-actions">
            <Button
              label={isResubmit ? "Resubmit Work Order" : "Submit Work Order"}
              className="btn btn-primary"
              icon={<i className="bx bx-send" />}
              disabled={!scopeValid || !costValid || isSubmitting}
              loading={isSubmitting}
              onClick={handleSubmit}
            />
          </div>
        </div>
      </PanelContent>
    </Panel>
  );
}

const MAX_VISIBLE_THUMBS = 4;

interface VendorSRDetailViewProps {
  cuid: string;
  uid: string;
  backUrl: string;
  request: MaintenanceRequest | null;
  isLoading: boolean;
  mediaItems: MediaItem[];
  showGalleryModal: boolean;
  setShowGalleryModal: (open: boolean) => void;
  canAccept: boolean;
  canDecline: boolean;
  woStatus: string | undefined;
  // Accept
  showAcceptConfirm: boolean;
  setShowAcceptConfirm: (open: boolean) => void;
  techName: string;
  setTechName: (v: string) => void;
  techPhone: string;
  setTechPhone: (v: string) => void;
  techEmail: string;
  setTechEmail: (v: string) => void;
  handleAcceptConfirm: () => void;
  isAccepting: boolean;
  // Decline
  showDeclineConfirm: boolean;
  setShowDeclineConfirm: (open: boolean) => void;
  declineReason: string;
  setDeclineReason: (v: string) => void;
  handleDeclineConfirm: () => void;
  isDeclining: boolean;
  // Work order
  submitWorkOrder: (p: SubmitWorkOrderPayload) => void;
  isSubmittingWorkOrder: boolean;
  // Navigation
  handleBack: () => void;
}

export function VendorSRDetailView({
  cuid,
  uid,
  backUrl,
  request,
  isLoading,
  mediaItems,
  showGalleryModal,
  setShowGalleryModal,
  canAccept,
  canDecline,
  woStatus,
  showAcceptConfirm,
  setShowAcceptConfirm,
  techName,
  setTechName,
  techPhone,
  setTechPhone,
  techEmail,
  setTechEmail,
  handleAcceptConfirm,
  isAccepting,
  showDeclineConfirm,
  setShowDeclineConfirm,
  declineReason,
  setDeclineReason,
  handleDeclineConfirm,
  isDeclining,
  submitWorkOrder,
  isSubmittingWorkOrder,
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
                        {typeof request.description === "object"
                          ? request.description.text
                          : request.description}
                      </p>
                      <InfoGrid
                        items={[
                          {
                            label: "Category",
                            value: CATEGORY_LABEL[request.category],
                          },
                          ...(request.locationDescription
                            ? [
                                {
                                  label: "Location",
                                  value: request.locationDescription,
                                },
                              ]
                            : []),
                          {
                            label: "Permission to Enter",
                            value: (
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
                            ),
                          },
                          {
                            label: "Pets on Premises",
                            value: (
                              <span
                                className={
                                  request.hasPets
                                    ? "mr-pets-yes"
                                    : "mr-access-no"
                                }
                              >
                                {request.hasPets
                                  ? "Yes — please be aware"
                                  : "No"}
                              </span>
                            ),
                          },
                          ...(request.scheduledDate
                            ? [
                                {
                                  label: "Scheduled Date",
                                  value: fmtDate(request.scheduledDate),
                                },
                              ]
                            : []),
                        ]}
                      />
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

            {mediaItems.length > 0 && (
              <div className="flex-row">
                <PanelsWrapper>
                  <Panel variant="alt-2">
                    <PanelHeader
                      header={{
                        title: (
                          <>
                            <i className="bx bx-images" /> Attachments (
                            {mediaItems.length})
                          </>
                        ),
                      }}
                    />
                    <PanelContent>
                      <div className="mr-panel-body--compact">
                        <div className="tsr-media-grid">
                          {mediaItems
                            .slice(0, MAX_VISIBLE_THUMBS)
                            .map((item, i) => (
                              <button
                                key={i}
                                type="button"
                                className="tsr-media-thumb"
                                onClick={() => setShowGalleryModal(true)}
                                title={item.filename ?? `Photo ${i + 1}`}
                              >
                                {item.type === "video" ? (
                                  <div className="tsr-media-thumb__video">
                                    <i className="bx bx-play-circle" />
                                    <span>{item.filename ?? "Video"}</span>
                                  </div>
                                ) : (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={item.url}
                                    alt={item.filename ?? `Photo ${i + 1}`}
                                  />
                                )}
                              </button>
                            ))}
                          {mediaItems.length > MAX_VISIBLE_THUMBS && (
                            <button
                              type="button"
                              className="tsr-media-thumb tsr-media-thumb--more"
                              onClick={() => setShowGalleryModal(true)}
                              title={`View all ${mediaItems.length} attachments`}
                            >
                              +{mediaItems.length - MAX_VISIBLE_THUMBS} more
                            </button>
                          )}
                        </div>
                      </div>
                    </PanelContent>
                  </Panel>
                </PanelsWrapper>
              </div>
            )}

            <div className="flex-row">
              <PanelsWrapper>
                <VendorWorkOrderPanel
                  workOrder={request.workOrder}
                  onSubmit={submitWorkOrder}
                  isSubmitting={isSubmittingWorkOrder}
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

        {/* Accept Assignment Modal */}
        <Modal
          isOpen={showAcceptConfirm}
          onClose={() => setShowAcceptConfirm(false)}
          size="medium"
        >
          <Modal.Header
            title="Accept Assignment"
            onClose={() => setShowAcceptConfirm(false)}
          />
          <Modal.Content>
            <p className="modal-body-text">
              Confirm you are accepting this assignment. The request status will
              move to <strong>In Progress</strong>.
            </p>

            <div className="form-fields">
              <FormField error={{ msg: "", touched: false }}>
                <FormLabel
                  htmlFor="tech-name"
                  label="Technician Name (optional)"
                />
                <FormInput
                  type="text"
                  id="tech-name"
                  name="tech-name"
                  value={techName}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setTechName(e.target.value)
                  }
                  placeholder="Name of the technician assigned to this job"
                  disabled={isAccepting}
                />
              </FormField>
            </div>

            <div className="form-row-2">
              <FormField error={{ msg: "", touched: false }}>
                <FormLabel htmlFor="tech-phone" label="Phone" />
                <FormInput
                  type="text"
                  id="tech-phone"
                  name="tech-phone"
                  value={techPhone}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setTechPhone(e.target.value)
                  }
                  placeholder="Phone number"
                  disabled={isAccepting}
                />
              </FormField>
              <FormField error={{ msg: "", touched: false }}>
                <FormLabel htmlFor="tech-email" label="Email" />
                <FormInput
                  type="email"
                  id="tech-email"
                  name="tech-email"
                  value={techEmail}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setTechEmail(e.target.value)
                  }
                  placeholder="Email address"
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
        <Modal
          isOpen={showDeclineConfirm}
          onClose={() => setShowDeclineConfirm(false)}
          size="medium"
        >
          <Modal.Header
            title="Decline Assignment"
            onClose={() => setShowDeclineConfirm(false)}
          />
          <Modal.Content>
            <p className="modal-body-text">
              Are you sure you want to decline this assignment? The request will
              be returned to the property manager for reassignment.
            </p>
            <div className="form-fields">
              <FormField error={{ msg: "", touched: false }}>
                <FormLabel htmlFor="decline-reason" label="Reason (optional)" />
                <TextArea
                  id="decline-reason"
                  name="decline-reason"
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="Let the property manager know why you're declining..."
                  rows={3}
                  disabled={isDeclining}
                />
              </FormField>
            </div>
          </Modal.Content>
          <Modal.Footer>
            <Button
              label="Cancel"
              className="btn btn-default"
              onClick={() => setShowDeclineConfirm(false)}
              disabled={isDeclining}
            />
            <Button
              label={isDeclining ? "Declining..." : "Decline Assignment"}
              className="btn btn-danger"
              icon={<i className="bx bx-x" />}
              onClick={handleDeclineConfirm}
              loading={isDeclining}
              disabled={isDeclining}
            />
          </Modal.Footer>
        </Modal>

        {/* Gallery Modal */}
        {mediaItems.length > 0 && (
          <Modal
            isOpen={showGalleryModal}
            onClose={() => setShowGalleryModal(false)}
            size="medium"
          >
            <Modal.Header
              title={`Attachments (${mediaItems.length})`}
              onClose={() => setShowGalleryModal(false)}
            />
            <Modal.Content>
              <ImageGallery
                mediaItems={mediaItems}
                title="Attachments"
                layout="grid"
              />
            </Modal.Content>
          </Modal>
        )}
      </div>
    </div>
  );
}
