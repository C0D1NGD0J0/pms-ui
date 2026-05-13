import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { InfoGrid } from "@components/InfoGrid";
import { Timeline } from "@components/Timeline";
import { Icon } from "@src/components/Icon/Icon";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { ImageGallery } from "@components/ImageGallery";
import type { TimelineItem } from "@components/Timeline";
import type { MediaItem } from "@components/ImageGallery";
import React, { ChangeEvent, useState, useMemo } from "react";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import { SubmitInvoiceModal } from "@maintenanceRequest/[mruid]/components/SubmitInvoiceModal";
import {
  RichTextArea,
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Select,
  Button,
  Modal,
} from "@components/FormElements";
import {
  useWorkOrderForm,
  centsToDisplay,
  buildTimeline,
} from "@vendorsPortal/service-requests/hooks/useVendorServiceRequestDetailLogic";
import {
  MR_STATUS_BADGE_MAP as STATUS_BADGE_MAP,
  MR_CATEGORY_LABEL as CATEGORY_LABEL,
  MR_STATUS_LABEL as STATUS_LABEL,
  WO_STATUS_BADGE,
  WO_STATUS_LABEL,
} from "@utils/statusMaps";
import type {
  SubmitWorkOrderPayload,
  SubmitInvoicePayload,
  MRWorkOrderLineItem,
  MaintenanceRequest,
  MRInvoiceSource,
  MRPriority,
} from "@interfaces/maintenanceRequest.interface";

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
    invoiceSource,
    setInvoiceSource,
    externalInvoiceId,
    setExternalInvoiceId,
    externalInvoiceUrl,
    setExternalInvoiceUrl,
    isExternalSource,
    lineItems,
    scopeValid,
    costValid,
    formValid,
    lineItemErrors,
    lineItemsTotal,
    hasLineItems,
    priceDisplays,
    touched,
    setTouched,
    addLineItem,
    removeLineItem,
    updateLineItem,
    handleSubmit,
  } = useWorkOrderForm(onSubmit);
  const isResubmit = workOrder?.status === "rejected";
  const [showForm, setShowForm] = useState(isResubmit);

  const invoiceSourceOptions: { label: string; value: MRInvoiceSource }[] = [
    { label: "Manual", value: "manual" },
    { label: "QuickBooks", value: "quickbooks" },
    { label: "FreshBooks", value: "freshbooks" },
    { label: "Jobber", value: "jobber" },
  ];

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
                {typeof workOrder.scope === "object"
                  ? workOrder.scope.text
                  : workOrder.scope}
              </p>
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
              <>
                <h4 className="section-title">Line Items</h4>
                <InfoGrid
                  items={workOrder.lineItems!.map((item) => ({
                    label: `${item.description} (x${item.quantity})`,
                    value: centsToDisplay(item.amountInCents),
                  }))}
                />
              </>
            )}
            {workOrder.status === "pending_review" && (
              <p className="mr-description muted">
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

  if (!showForm && !isResubmit) {
    return (
      <Panel variant="alt-2">
        <PanelHeader header={{ title: "Work Order" }} />
        <PanelContent>
          <div className="mr-panel-body">
            <p className="mr-description">
              Submit a work order for PM approval before accepting this
              assignment. Include scope of work, estimated cost, and line items.
            </p>
            <div className="mr-panel-actions">
              <Button
                label="Add Work Order"
                className="btn btn-primary"
                icon={<i className="bx bx-plus" />}
                onClick={() => setShowForm(true)}
              />
            </div>
          </div>
        </PanelContent>
      </Panel>
    );
  }

  return (
    <Panel variant="alt-2">
      <PanelHeader
        header={{ title: isResubmit ? "Resubmit Work Order" : "Work Order" }}
      />
      <PanelContent>
        <div className="mr-panel-body resource-form">
          {isResubmit && workOrder?.rejectionReason && (
            <div className="mr-completion-note mr-completion-note--warning">
              <p>
                <strong>Rejection reason:</strong> {workOrder.rejectionReason}
              </p>
            </div>
          )}
          <div className="form-fields">
            <FormField>
              <FormLabel htmlFor="wo-scope" label="Scope of Work" required />
              <RichTextArea
                name="wo-scope"
                value={scope}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setScope(e.target.value)
                }
                placeholder="Describe the work to be performed, materials needed, and estimated time…"
                rows={5}
                disabled={isSubmitting}
              />
            </FormField>
            {touched.scope && !scopeValid && (
              <span className="sr-field-error">
                Scope must be at least 10 characters
              </span>
            )}
          </div>

          <div className="form-row-2">
            {!hasLineItems && (
              <FormField
                error={{
                  msg: !costValid ? "Estimated cost is required" : "",
                  touched: !!touched.estimatedCost,
                }}
              >
                <FormLabel htmlFor="wo-cost" label="Estimated Cost" required />
                <FormInput
                  id="wo-cost"
                  name="wo-cost"
                  type="text"
                  value={estimatedCost}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setEstimatedCost(e.target.value)
                  }
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, estimatedCost: true }))
                  }
                  placeholder="0.00"
                  disabled={isSubmitting}
                  hasError={!!touched.estimatedCost && !costValid}
                />
              </FormField>
            )}
            <FormField>
              <FormLabel htmlFor="wo-invoice-source" label="Invoice Source" />
              <Select
                id="wo-invoice-source"
                name="wo-invoice-source"
                value={invoiceSource}
                options={invoiceSourceOptions}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  setInvoiceSource(e.target.value as MRInvoiceSource)
                }
                disabled={isSubmitting}
              />
            </FormField>
          </div>

          {isExternalSource && (
            <div className="form-row-2">
              <FormField>
                <FormLabel
                  htmlFor="wo-ext-invoice-id"
                  label="External Invoice ID"
                />
                <FormInput
                  id="wo-ext-invoice-id"
                  name="wo-ext-invoice-id"
                  type="text"
                  value={externalInvoiceId}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setExternalInvoiceId(e.target.value)
                  }
                  placeholder="e.g. INV-00123"
                  disabled={isSubmitting}
                />
              </FormField>
              <FormField>
                <FormLabel
                  htmlFor="wo-ext-invoice-url"
                  label="External Invoice URL"
                />
                <FormInput
                  id="wo-ext-invoice-url"
                  name="wo-ext-invoice-url"
                  type="url"
                  value={externalInvoiceUrl}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setExternalInvoiceUrl(e.target.value)
                  }
                  placeholder="https://..."
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          )}

          <div className="form-fields">
            <FormField>
              <FormLabel
                htmlFor="wo-notes"
                label="Additional Notes (optional)"
              />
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
          </div>

          <div className="form-fields">
            <FormField>
              <FormLabel
                htmlFor="wo-lines"
                label="Line Items (optional)"
                className="mb-4"
              />
              {lineItems.map((item: MRWorkOrderLineItem, idx: number) => (
                <div key={idx} className="mr-line-item-row resource-form mb-4">
                  <FormField
                    error={{
                      msg: lineItemErrors[idx]?.description || "",
                      touched: !!touched.lineItems && !!item.description.trim(),
                    }}
                  >
                    {idx === 0 && (
                      <FormLabel
                        htmlFor={`wo-line-desc-${idx}`}
                        label="Description"
                      />
                    )}
                    <FormInput
                      id={`wo-line-desc-${idx}`}
                      name={`wo-line-desc-${idx}`}
                      type="text"
                      value={item.description}
                      onChange={(e: ChangeEvent<HTMLInputElement>) =>
                        updateLineItem(idx, "description", e.target.value)
                      }
                      placeholder="e.g. Cartridge replacement"
                      disabled={isSubmitting}
                      hasError={
                        !!touched.lineItems &&
                        !!lineItemErrors[idx]?.description
                      }
                    />
                  </FormField>
                  <FormField
                    error={{
                      msg: lineItemErrors[idx]?.quantity || "",
                      touched: !!touched.lineItems && !!item.description.trim(),
                    }}
                  >
                    {idx === 0 && (
                      <FormLabel htmlFor={`wo-line-qty-${idx}`} label="Qty" />
                    )}
                    <FormInput
                      id={`wo-line-qty-${idx}`}
                      name={`wo-line-qty-${idx}`}
                      type="text"
                      value={String(item.quantity)}
                      onChange={(e: ChangeEvent<HTMLInputElement>) =>
                        updateLineItem(idx, "quantity", e.target.value)
                      }
                      placeholder="1"
                      disabled={isSubmitting}
                      hasError={
                        !!touched.lineItems && !!lineItemErrors[idx]?.quantity
                      }
                    />
                  </FormField>
                  <FormField
                    error={{
                      msg: lineItemErrors[idx]?.unitPrice || "",
                      touched: !!touched.lineItems && !!item.description.trim(),
                    }}
                  >
                    {idx === 0 && (
                      <FormLabel
                        htmlFor={`wo-line-price-${idx}`}
                        label="Unit Price"
                      />
                    )}
                    <FormInput
                      id={`wo-line-price-${idx}`}
                      name={`wo-line-price-${idx}`}
                      type="text"
                      value={
                        priceDisplays[idx] ??
                        String(item.unitPriceInCents / 100)
                      }
                      onChange={(e: ChangeEvent<HTMLInputElement>) =>
                        updateLineItem(idx, "unitPriceInCents", e.target.value)
                      }
                      placeholder="0.00"
                      disabled={isSubmitting}
                      hasError={
                        !!touched.lineItems && !!lineItemErrors[idx]?.unitPrice
                      }
                    />
                  </FormField>
                  <div
                    style={{
                      display: "flex",
                      gap: "0.5rem",
                      alignItems: "center",
                      minHeight: "90%",
                      justifyContent: "center",
                    }}
                  >
                    <Icon
                      className="btn-ghost danger btn-outline"
                      name="bx-trash"
                      size="2rem"
                      onClick={() => removeLineItem(idx)}
                    />
                    <Icon
                      className="btn-ghost primary btn-outline"
                      name="bx-plus"
                      size="2rem"
                      disabled={isSubmitting}
                      onClick={() => addLineItem()}
                    />
                  </div>
                </div>
              ))}
            </FormField>
          </div>
          {lineItemsTotal > 0 && (
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "1rem",
                borderTop: "1px solid #ccc",
              }}
            >
              <span className="info-label">
                <strong>Estimated Total</strong>
              </span>
              <span className="highlight-value">
                <strong>{(lineItemsTotal / 100).toFixed(2)}</strong>
              </span>
            </div>
          )}
          <div className="mr-panel-actions">
            {!isResubmit && (
              <Button
                label="Cancel"
                className="btn btn-default"
                onClick={() => setShowForm(false)}
                disabled={isSubmitting}
              />
            )}
            <Button
              label={isResubmit ? "Resubmit Work Order" : "Submit Work Order"}
              className="btn btn-primary"
              icon={<i className="bx bx-check" />}
              disabled={!formValid || isSubmitting}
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
  mruid: string;
  backUrl: string;
  request: MaintenanceRequest | null;
  isLoading: boolean;
  mediaItems: MediaItem[];
  showGalleryModal: boolean;
  setShowGalleryModal: (open: boolean) => void;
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
  declineReason: string;
  setDeclineReason: (v: string) => void;
  handleDeclineConfirm: () => void;
  isDeclining: boolean;
  // Work order
  submitWorkOrder: (p: SubmitWorkOrderPayload) => void;
  isSubmittingWorkOrder: boolean;
  // Mark work done
  showCompleteModal: boolean;
  setShowCompleteModal: (open: boolean) => void;
  handleMarkWorkDone: (payload: { completionNotes?: string; actualCost?: number }) => void;
  isMarkingWorkDone: boolean;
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
  showGalleryModal,
  setShowGalleryModal,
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
  declineReason,
  setDeclineReason,
  handleDeclineConfirm,
  isDeclining,
  submitWorkOrder,
  isSubmittingWorkOrder,
  showCompleteModal,
  setShowCompleteModal,
  handleMarkWorkDone,
  isMarkingWorkDone,
  showInvoiceModal,
  setShowInvoiceModal,
  handleSubmitInvoice,
  handleBack,
}: VendorSRDetailViewProps) {
  const [completionNotes, setCompletionNotes] = useState("");
  const [actualCost, setActualCost] = useState("");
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

        {/* Mark Work Done Modal */}
        <Modal
          isOpen={showCompleteModal}
          onClose={() => {
            setShowCompleteModal(false);
            setCompletionNotes("");
            setActualCost("");
          }}
          size="medium"
          destroyOnHidden
        >
          <Modal.Header
            title="Mark Work as Done"
            onClose={() => {
              setShowCompleteModal(false);
              setCompletionNotes("");
              setActualCost("");
            }}
          />
          <Modal.Content className="resource-form">
            <p className="modal-body-text">
              Confirm that the work has been completed. The property manager will
              be notified and can finalize the request.
            </p>
            <div className="form-fields">
              <FormField>
                <FormLabel
                  htmlFor="wd-notes"
                  label="Completion Notes"
                  required
                />
                <TextArea
                  id="wd-notes"
                  name="wd-notes"
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="Describe the work completed, any issues encountered, parts replaced, etc."
                  rows={4}
                  disabled={isMarkingWorkDone}
                />
                {completionNotes.trim().length > 0 &&
                  completionNotes.trim().length < 10 && (
                    <span className="sr-field-error">
                      Notes must be at least 10 characters
                    </span>
                  )}
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel
                  htmlFor="wd-cost"
                  label="Actual Cost ($) (optional)"
                />
                <FormInput
                  id="wd-cost"
                  name="wd-cost"
                  type="text"
                  value={actualCost}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setActualCost(e.target.value)
                  }
                  placeholder="0.00"
                  disabled={isMarkingWorkDone}
                />
              </FormField>
            </div>
          </Modal.Content>
          <Modal.Footer>
            <Button
              label="Cancel"
              className="btn btn-default"
              onClick={() => {
                setShowCompleteModal(false);
                setCompletionNotes("");
                setActualCost("");
              }}
              disabled={isMarkingWorkDone}
            />
            <Button
              label={isMarkingWorkDone ? "Submitting..." : "Mark as Done"}
              className="btn btn-primary"
              icon={<i className="bx bx-check-circle" />}
              disabled={
                isMarkingWorkDone || completionNotes.trim().length < 10
              }
              loading={isMarkingWorkDone}
              onClick={() =>
                handleMarkWorkDone({
                  completionNotes: completionNotes.trim(),
                  actualCost: actualCost
                    ? parseFloat(actualCost) || undefined
                    : undefined,
                })
              }
            />
          </Modal.Footer>
        </Modal>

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
