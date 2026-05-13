import React, { useMemo } from "react";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { InfoGrid } from "@components/InfoGrid";
import { Timeline } from "@components/Timeline";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { ImageGallery } from "@components/ImageGallery";
import type { TimelineItem } from "@components/Timeline";
import type { MediaItem } from "@components/ImageGallery";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { TextArea, Button, Modal } from "@components/FormElements";
import type { PaymentListItem } from "@interfaces/payment.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  MaintenanceRequest,
  MRWorkOrderStatus,
} from "@interfaces/maintenanceRequest.interface";

import { TenantFeedbackModal } from "../../components/TenantFeedbackModal";
import { PayConfirmModal } from "../../../payments/components/PayConfirmModal";
import {
  AVAILABILITY_LABEL,
  STATUS_BADGE_MAP,
  WO_STATUS_BADGE,
  WO_STATUS_LABEL,
  type NoteEntry,
  CATEGORY_LABEL,
  PRIORITY_LABEL,
  centsToDisplay,
  STATUS_LABEL,
  ROLE_LABEL,
} from "../../hooks";

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

const MAX_VISIBLE_THUMBS = 4;

interface TenantSRDetailViewProps {
  backUrl: string;
  request: MaintenanceRequest | null;
  isLoading: boolean;
  mediaItems: MediaItem[];
  timeline: TimelineItem[];
  canCancel: boolean | null;
  canEdit: boolean | null;
  handleEditRequest: () => void;
  notes: NoteEntry[];
  noteText: string;
  setNoteText: (text: string) => void;
  selectedNote: NoteEntry | null;
  setSelectedNote: (note: NoteEntry | null) => void;
  showCancelModal: boolean;
  setShowCancelModal: (open: boolean) => void;
  cancelReason: string;
  setCancelReason: (reason: string) => void;
  showWorkOrderModal: boolean;
  setShowWorkOrderModal: (open: boolean) => void;
  showGalleryModal: boolean;
  setShowGalleryModal: (open: boolean) => void;
  showAddNoteModal: boolean;
  setShowAddNoteModal: (open: boolean) => void;
  showViewNoteModal: boolean;
  setShowViewNoteModal: (open: boolean) => void;
  handleAddNote: () => void;
  handleConfirmCancel: () => void;
  showFeedbackModal: boolean;
  setShowFeedbackModal: (open: boolean) => void;
  submitFeedback: (data: {
    status: "confirmed" | "disputed";
    rating?: number;
    comment?: string;
  }) => void;
  isSubmittingFeedback: boolean;
  handleBack: () => void;
  // Payment
  showPayNow: boolean;
  linkedPayment: PaymentListItem | null;
  paymentMethod: {
    hasPaymentMethod: boolean;
    bankName?: string;
    last4?: string;
    accountType?: string;
    type?: string;
  } | null;
  confirmPayment: PaymentListItem | null;
  setConfirmPayment: (p: PaymentListItem | null) => void;
  isPayingCharge: boolean;
  isRedirecting: boolean;
  handlePayNow: () => void;
  handleConfirmPay: () => void;
  handlePayWithCard: (pytuid: string) => void;
}

export function TenantSRDetailView({
  request,
  isLoading,
  mediaItems,
  timeline,
  canCancel,
  canEdit,
  handleEditRequest,
  notes,
  noteText,
  setNoteText,
  selectedNote,
  setSelectedNote,
  showCancelModal,
  setShowCancelModal,
  cancelReason,
  setCancelReason,
  showWorkOrderModal,
  setShowWorkOrderModal,
  showGalleryModal,
  setShowGalleryModal,
  showAddNoteModal,
  setShowAddNoteModal,
  showViewNoteModal,
  setShowViewNoteModal,
  handleAddNote,
  handleConfirmCancel,
  showFeedbackModal,
  setShowFeedbackModal,
  submitFeedback,
  isSubmittingFeedback,
  handleBack,
  showPayNow,
  linkedPayment,
  paymentMethod,
  confirmPayment,
  setConfirmPayment,
  isPayingCharge,
  isRedirecting,
  handlePayNow,
  handleConfirmPay,
  handlePayWithCard,
}: TenantSRDetailViewProps) {
  const noteColumns: TableColumn<NoteEntry>[] = useMemo(
    () => [
      {
        title: "From",
        dataIndex: "authorName",
        width: "22rem",
        render: (_: string, record: NoteEntry) => (
          <div className="tsr-note-author">
            <span className="tsr-note-author-name">{record.authorName}</span>
            <span
              className={`tsr-note-role tsr-note-role--${record.authorRole}`}
            >
              {ROLE_LABEL[record.authorRole]}
            </span>
          </div>
        ),
      },
      {
        title: "Note",
        dataIndex: "content",
        render: (value: string) => (
          <span className="tsr-note-preview">
            {value.length > 120 ? `${value.slice(0, 120)}…` : value}
          </span>
        ),
      },
      {
        title: "Date",
        dataIndex: "createdAt",
        width: "13rem",
        render: (value: string) => fmtDate(value),
      },
      {
        title: "",
        dataIndex: "id",
        width: "6rem",
        render: (_: string, record: NoteEntry) => (
          <div className="action-icons">
            <button
              className="action-icon view-icon"
              title="View note"
              type="button"
              onClick={() => {
                setSelectedNote(record);
                setShowViewNoteModal(true);
              }}
            >
              <i className="bx bx-show" />
            </button>
          </div>
        ),
      },
    ],
    [setSelectedNote, setShowViewNoteModal]
  );

  if (isLoading) {
    return <Loading description="Loading request…" />;
  }

  if (!request) {
    return (
      <EmptyState
        type="error"
        title="Request not found"
        description="This service request does not exist or you do not have access."
        action={
          <Button
            label="Back to My Requests"
            className="btn btn-primary"
            onClick={handleBack}
          />
        }
      />
    );
  }

  const visibleThumbs = mediaItems.slice(0, MAX_VISIBLE_THUMBS);
  const extraCount = mediaItems.length - MAX_VISIBLE_THUMBS;

  return (
    <div className="page-container">
      <div className="page tenant-sr-detail-page">
        <PageHeader
          title={request.title}
          withBreadcrumb={false}
          headerBtn={
            <div className="tsr-header-actions">
              {canEdit && (
                <Button
                  label="Edit Request"
                  className="btn btn-outline"
                  icon={<i className="bx bx-edit" />}
                  onClick={handleEditRequest}
                />
              )}
              {canCancel && (
                <Button
                  label="Cancel Request"
                  className="btn btn-outline-danger"
                  icon={<i className="bx bx-x-circle" />}
                  onClick={() => setShowCancelModal(true)}
                />
              )}
              <Button
                label="Back"
                className="btn btn-outline"
                icon={<i className="bx bx-arrow-back" />}
                onClick={handleBack}
              />
            </div>
          }
        />

        <div className="tsr-meta-strip">
          <div className="tsr-meta-item">
            <span className="tsr-meta-label">Status</span>
            <StatusBadge status={STATUS_BADGE_MAP[request.status]}>
              {STATUS_LABEL[request.status]}
            </StatusBadge>
          </div>
          <div className="tsr-meta-item">
            <span className="tsr-meta-label">Priority</span>
            <PriorityBadge priority={request.priority}>
              {PRIORITY_LABEL[request.priority]}
            </PriorityBadge>
          </div>
          <div className="tsr-meta-item">
            <span className="tsr-meta-label">Category</span>
            <span className="tsr-meta-value">
              <StatusBadge status={STATUS_BADGE_MAP["pending"]}>
                {CATEGORY_LABEL[request.category]}
              </StatusBadge>
            </span>
          </div>
          <div className="tsr-meta-item">
            <span className="tsr-meta-label">Ref #</span>
            <span className="sr-ref-chip">{request.mruid}</span>
          </div>
          <div className="tsr-meta-item">
            <span className="tsr-meta-label">Submitted</span>
            <span className="tsr-meta-value">{fmtDate(request.createdAt)}</span>
          </div>
        </div>

        <div className="tsr-body">
          <div className="tsr-main">
            <PanelsWrapper>
              <Panel variant="default">
                <PanelHeader
                  header={{
                    title: (
                      <>
                        <i className="bx bx-tool" /> Request Details
                      </>
                    ),
                  }}
                />
                <PanelContent>
                  <div className="mr-panel-body">
                    <div className="tsr-panel-section">
                      <h4 className="tsr-panel-section__title">
                        <i className="bx bx-file-blank" /> Description
                      </h4>
                      <p className="tsr-description-text">
                        {request.description.text}
                      </p>
                    </div>

                    <div className="tsr-panel-section">
                      <h4 className="tsr-panel-section__title">
                        <i className="bx bx-map" /> Location & Property
                      </h4>
                      <div className="tsr-detail-grid">
                        {request.locationDescription && (
                          <div className="tsr-detail-block">
                            <span className="tsr-detail-label">
                              <i className="bx bx-map-pin" /> Room / Location
                            </span>
                            <span className="tsr-detail-value">
                              {request.locationDescription}
                            </span>
                          </div>
                        )}
                        {request.propertyAddress && (
                          <div className="tsr-detail-block">
                            <span className="tsr-detail-label">
                              <i className="bx bx-building-house" /> Property
                            </span>
                            <span className="tsr-detail-value">
                              {request.propertyAddress}
                            </span>
                          </div>
                        )}
                        <div className="tsr-detail-block">
                          <span className="tsr-detail-label">
                            <i className="bx bx-door-open" /> Entry Permission
                          </span>
                          <span className="tsr-detail-value">
                            {request.permissionToEnter
                              ? "Allowed without you present"
                              : "Must be present during visit"}
                          </span>
                        </div>
                        {request.hasPets && (
                          <div className="tsr-detail-block">
                            <span className="tsr-detail-label">
                              <i className="bx bx-dog" /> Pets
                            </span>
                            <span className="tsr-detail-value">
                              Pets on premises
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="tsr-panel-section">
                      <h4 className="tsr-panel-section__title">
                        <i className="bx bx-calendar-check" /> Scheduling
                      </h4>
                      <div className="tsr-detail-grid">
                        <div className="tsr-detail-block">
                          <span className="tsr-detail-label">
                            <i className="bx bx-calendar" /> Preferred Date
                          </span>
                          <span className="tsr-detail-value">
                            {fmtDate(request.availabilityInfo?.preferredDate)}
                          </span>
                        </div>
                        {(request.availabilityInfo?.options ?? []).length >
                          0 && (
                          <div className="tsr-detail-block">
                            <span className="tsr-detail-label">
                              <i className="bx bx-time" /> Availability Windows
                            </span>
                            <div className="tsr-chip-row">
                              {(request.availabilityInfo?.options ?? []).map(
                                (opt) => (
                                  <span key={opt} className="tsr-avail-chip">
                                    {AVAILABILITY_LABEL[opt]}
                                  </span>
                                )
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>

            {mediaItems.length > 0 && (
              <PanelsWrapper>
                <Panel variant="default">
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
                      <p className="tsr-media-section-label">
                        <i className="bx bx-images" /> Photos &amp; Videos
                      </p>
                      <div className="tsr-media-grid">
                        {visibleThumbs.map((item, i) => (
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
                        {extraCount > 0 && (
                          <button
                            type="button"
                            className="tsr-media-thumb tsr-media-thumb--more"
                            onClick={() => setShowGalleryModal(true)}
                            title={`View all ${mediaItems.length} attachments`}
                          >
                            +{extraCount} more
                          </button>
                        )}
                      </div>
                    </div>
                  </PanelContent>
                </Panel>
              </PanelsWrapper>
            )}

            {(request.completionNotes ?? []).length > 0 && (
              <PanelsWrapper>
                <Panel variant="default">
                  <PanelHeader
                    header={{
                      title: (
                        <>
                          <i className="bx bx-check-double" /> Completion Notes
                        </>
                      ),
                    }}
                  />
                  <PanelContent>
                    <div className="mr-panel-body">
                      {(request.completionNotes ?? []).map((note, i) => (
                        <div key={note._id ?? i} className="tsr-note-card">
                          <i className="bx bx-check-circle tsr-note-card__icon" />
                          <div className="tsr-note-card__body">
                            <p className="tsr-note-text">{note.note}</p>
                            <span className="tsr-note-meta">
                              {fmtDate(note.createdAt)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </PanelContent>
                </Panel>
              </PanelsWrapper>
            )}

            {request.status === "completed" &&
              !request.tenantFeedback?.submittedAt && (
                <Banner
                  type="info"
                  icon="bx-message-square-dots"
                  title="How was the service?"
                  description="Rate your experience and let us know if the work was satisfactory."
                  actions={[
                    {
                      label: "Leave Feedback",
                      onClick: () => setShowFeedbackModal(true),
                      variant: "primary",
                    },
                  ]}
                />
              )}

            {request.tenantFeedback?.submittedAt && (
              <PanelsWrapper>
                <Panel variant="default">
                  <PanelHeader
                    header={{
                      title: (
                        <>
                          <i className="bx bx-message-check" /> Your Feedback
                        </>
                      ),
                    }}
                  />
                  <PanelContent>
                    <div className="mr-panel-body">
                      <div className="tsr-feedback-display">
                        <div className="tsr-feedback-display__stars">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <i
                              key={star}
                              className={`bx ${
                                star <= (request.tenantFeedback?.rating ?? 0)
                                  ? "bxs-star"
                                  : "bx-star"
                              } tsr-feedback-display__star`}
                            />
                          ))}
                        </div>
                        <StatusBadge
                          status={
                            request.tenantFeedback?.status === "confirmed"
                              ? "completed"
                              : "error"
                          }
                        >
                          {request.tenantFeedback?.status === "confirmed"
                            ? "Confirmed"
                            : "Disputed"}
                        </StatusBadge>
                      </div>
                      {request.tenantFeedback?.comment && (
                        <p className="tsr-feedback-display__comment">
                          {request.tenantFeedback.comment}
                        </p>
                      )}
                      <span className="tsr-feedback-display__date">
                        Submitted {fmtDate(request.tenantFeedback.submittedAt)}
                      </span>
                    </div>
                  </PanelContent>
                </Panel>
              </PanelsWrapper>
            )}

            {request.invoice && (
              <PanelsWrapper>
                <Panel variant="default">
                  <PanelHeader
                    header={{
                      title: (
                        <>
                          <i className="bx bx-receipt" /> Invoice
                        </>
                      ),
                    }}
                  />
                  <PanelContent>
                    <div className="mr-panel-body">
                      <div className="tsr-invoice-summary">
                        <div className="tsr-invoice-icon">
                          <i className="bx bx-money" />
                        </div>
                        <div className="tsr-invoice-amount">
                          {centsToDisplay(
                            request.invoice.amountInCents,
                            request.invoice.currency
                          )}
                        </div>
                        <StatusBadge
                          status={
                            request.invoice.status === "approved"
                              ? request.isBillable
                                ? request.invoice.tenantPaymentStatus === "paid"
                                  ? "completed"
                                  : "warning"
                                : "completed"
                              : request.invoice.status === "rejected"
                                ? "error"
                                : "warning"
                          }
                        >
                          {request.invoice.status === "approved"
                            ? request.isBillable
                              ? request.invoice.tenantPaymentStatus === "paid"
                                ? "Paid"
                                : "Payment Due"
                              : "No Charge"
                            : request.invoice.status === "rejected"
                              ? "Rejected"
                              : "Under Review"}
                        </StatusBadge>
                      </div>
                      {request.invoice.description && (
                        <p className="tsr-invoice-desc">
                          {request.invoice.description}
                        </p>
                      )}
                      {(request.invoice.lineItems?.length ?? 0) > 0 && (
                        <InfoGrid
                          items={request.invoice.lineItems!.map((item) => ({
                            label: `${item.description}${item.quantity > 1 ? ` (x${item.quantity})` : ""}`,
                            value: centsToDisplay(
                              item.amountInCents,
                              request.invoice!.currency
                            ),
                          }))}
                        />
                      )}
                      {(request.invoice.attachmentUrl ||
                        request.invoice.externalInvoiceUrl ||
                        showPayNow) && (
                        <div className="mr-panel-actions">
                          {(request.invoice.attachmentUrl ||
                            request.invoice.externalInvoiceUrl) && (
                            <Button
                              label="Download Invoice"
                              className="btn btn-outline btn-sm"
                              icon={<i className="bx bx-download" />}
                              onClick={() => {
                                const url =
                                  request.invoice!.attachmentUrl ||
                                  request.invoice!.externalInvoiceUrl;
                                if (url) window.open(url, "_blank");
                              }}
                            />
                          )}
                          {showPayNow && (
                            <Button
                              label="Pay Now"
                              className="btn btn-primary btn-sm"
                              icon={<i className="bx bx-credit-card" />}
                              onClick={handlePayNow}
                            />
                          )}
                        </div>
                      )}
                      {request.invoice.status === "rejected" &&
                        request.invoice.rejectionReason && (
                          <div className="tsr-invoice-rejection">
                            <i className="bx bx-info-circle" />
                            <span>{request.invoice.rejectionReason}</span>
                          </div>
                        )}
                    </div>
                  </PanelContent>
                </Panel>
              </PanelsWrapper>
            )}

            <PanelsWrapper>
              <Panel variant="alt-2">
                <Table<NoteEntry>
                  columns={noteColumns}
                  dataSource={notes}
                  loading={false}
                  rowKey="id"
                  withHeader
                  headerTitle="Communication Notes"
                  customFilters={
                    <button
                      type="button"
                      className="btn btn-primary btn-sm tsr-add-note-btn"
                      onClick={() => setShowAddNoteModal(true)}
                    >
                      <i className="bx bx-plus" />
                      Add Note
                    </button>
                  }
                  emptyText="No notes yet — use notes to communicate with your property manager or vendor."
                  pagination={false}
                />
              </Panel>
            </PanelsWrapper>
          </div>

          <div className="tsr-sidebar">
            <PanelsWrapper>
              <Panel variant="default">
                <PanelHeader
                  header={{
                    title: (
                      <>
                        <i className="bx bx-list-ol" /> Progress
                      </>
                    ),
                  }}
                />
                <PanelContent>
                  <div className="mr-panel-body--compact">
                    <Timeline items={timeline} />
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>

            {request.vendorId && (
              <PanelsWrapper>
                <Panel variant="default">
                  <PanelHeader
                    header={{
                      title: (
                        <>
                          <i className="bx bx-user-check" /> Assigned Vendor
                        </>
                      ),
                    }}
                  />
                  <PanelContent>
                    <div className="mr-panel-body--compact">
                      <div className="tsr-vendor-card">
                        <div className="tsr-vendor-avatar">
                          <i className="bx bx-wrench" />
                        </div>
                        <div className="tsr-vendor-info">
                          <span className="tsr-vendor-name">
                            {request.vendorName}
                          </span>
                          <StatusBadge
                            status={
                              request.status === "assigned"
                                ? "warning"
                                : request.status === "in_progress"
                                  ? "active"
                                  : request.status === "completed" ||
                                      request.status === "awaiting_invoice"
                                    ? "completed"
                                    : "inactive"
                            }
                          >
                            {request.status === "assigned"
                              ? "Pending Acceptance"
                              : request.status === "in_progress"
                                ? "In Progress"
                                : request.status === "awaiting_invoice"
                                  ? "Work Complete"
                                  : request.status === "completed"
                                    ? "Completed"
                                    : STATUS_LABEL[
                                          request.status as keyof typeof STATUS_LABEL
                                        ] ?? request.status}
                          </StatusBadge>
                          {request.scheduledDate && (
                            <span className="tsr-vendor-date">
                              <i className="bx bx-calendar-check" />
                              Scheduled: {fmtDate(request.scheduledDate)}
                            </span>
                          )}
                        </div>
                      </div>
                      {request.assignedTechnician && (
                        <div className="mr-technician-card">
                          <div className="mr-technician-card__header">
                            <i className="bx bx-hard-hat" />
                            <span>Technician on Site</span>
                          </div>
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
                      )}
                    </div>
                  </PanelContent>
                </Panel>
              </PanelsWrapper>
            )}

            {request.invoice ? (
              <PanelsWrapper>
                <Panel variant="default">
                  <PanelHeader
                    header={{
                      title: (
                        <>
                          <i className="bx bx-receipt" /> Invoice
                        </>
                      ),
                    }}
                  />
                  <PanelContent>
                    <div className="mr-panel-body--compact">
                      <div className="tsr-wo-summary">
                        <StatusBadge
                          status={
                            request.invoice.status === "approved"
                              ? request.isBillable
                                ? request.invoice.tenantPaymentStatus === "paid"
                                  ? "completed"
                                  : "warning"
                                : "completed"
                              : request.invoice.status === "rejected"
                                ? "error"
                                : "warning"
                          }
                        >
                          {request.invoice.status === "approved"
                            ? request.isBillable
                              ? request.invoice.tenantPaymentStatus === "paid"
                                ? "Paid"
                                : "Payment Due"
                              : "No Charge"
                            : request.invoice.status === "rejected"
                              ? "Rejected"
                              : "Under Review"}
                        </StatusBadge>
                        <p className="tsr-wo-summary__cost">
                          {centsToDisplay(
                            request.invoice.amountInCents,
                            request.invoice.currency
                          )}
                        </p>
                        {showPayNow && (
                          <Button
                            label="Pay Now"
                            className="btn btn-primary btn-sm"
                            icon={<i className="bx bx-credit-card" />}
                            onClick={handlePayNow}
                          />
                        )}
                      </div>
                    </div>
                  </PanelContent>
                </Panel>
              </PanelsWrapper>
            ) : (
              request.workOrder && (
                <PanelsWrapper>
                  <Panel variant="default">
                    <PanelHeader
                      header={{
                        title: (
                          <>
                            <i className="bx bx-clipboard" /> Work Order
                          </>
                        ),
                      }}
                    />
                    <PanelContent>
                      <div className="mr-panel-body--compact">
                        <div className="tsr-wo-summary">
                          <StatusBadge
                            status={
                              WO_STATUS_BADGE[
                                request.workOrder.status as MRWorkOrderStatus
                              ]
                            }
                          >
                            {
                              WO_STATUS_LABEL[
                                request.workOrder.status as MRWorkOrderStatus
                              ]
                            }
                          </StatusBadge>
                          <p className="tsr-wo-summary__cost">
                            Est.{" "}
                            {centsToDisplay(
                              request.workOrder.estimatedCostInCents
                            )}
                          </p>
                          {request.workOrder.status === "rejected" &&
                            request.workOrder.rejectionReason && (
                              <div className="tsr-invoice-rejection">
                                <i className="bx bx-info-circle" />
                                <span>
                                  <strong>Rejected:</strong>{" "}
                                  {request.workOrder.rejectionReason}
                                </span>
                              </div>
                            )}
                          <Button
                            label="View Work Order"
                            className="btn btn-outline btn-sm"
                            icon={<i className="bx bx-clipboard" />}
                            onClick={() => setShowWorkOrderModal(true)}
                          />
                        </div>
                      </div>
                    </PanelContent>
                  </Panel>
                </PanelsWrapper>
              )
            )}
          </div>
        </div>

        {/* Gallery Modal */}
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

        {/* Add Note Modal */}
        <Modal
          isOpen={showAddNoteModal}
          onClose={() => {
            setShowAddNoteModal(false);
            setNoteText("");
          }}
          size="small"
        >
          <Modal.Header
            title="Add Note"
            onClose={() => {
              setShowAddNoteModal(false);
              setNoteText("");
            }}
          />
          <Modal.Content>
            <p className="modal-body-text">
              Notes are visible to your property manager and the assigned
              vendor.
            </p>
            <TextArea
              id="noteText"
              name="noteText"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Enter your note or question…"
              rows={4}
            />
          </Modal.Content>
          <Modal.Footer>
            <div className="mr-panel-actions">
              <Button
                label="Cancel"
                className="btn btn-outline"
                onClick={() => {
                  setShowAddNoteModal(false);
                  setNoteText("");
                }}
              />
              <Button
                label="Post Note"
                className="btn btn-primary"
                onClick={handleAddNote}
                disabled={!noteText.trim()}
              />
            </div>
          </Modal.Footer>
        </Modal>

        {/* View Note Modal */}
        <Modal
          isOpen={showViewNoteModal}
          onClose={() => {
            setShowViewNoteModal(false);
            setSelectedNote(null);
          }}
          size="small"
        >
          <Modal.Header
            title="Note"
            onClose={() => {
              setShowViewNoteModal(false);
              setSelectedNote(null);
            }}
          />
          <Modal.Content>
            {selectedNote && (
              <div className="tsr-view-note">
                <div className="tsr-view-note__header">
                  <div className="tsr-view-note__from">
                    <span className="tsr-view-note__author">
                      {selectedNote.authorName}
                    </span>
                    <span
                      className={`tsr-note-role tsr-note-role--${selectedNote.authorRole}`}
                    >
                      {ROLE_LABEL[selectedNote.authorRole]}
                    </span>
                  </div>
                  <time className="tsr-view-note__date">
                    {fmtDate(selectedNote.createdAt)}
                  </time>
                </div>
                <p className="tsr-view-note__body">{selectedNote.content}</p>
              </div>
            )}
          </Modal.Content>
          <Modal.Footer>
            <Button
              label="Close"
              className="btn btn-outline"
              onClick={() => {
                setShowViewNoteModal(false);
                setSelectedNote(null);
              }}
            />
          </Modal.Footer>
        </Modal>

        {/* Work Order Modal */}
        {request.workOrder && (
          <Modal
            isOpen={showWorkOrderModal}
            onClose={() => setShowWorkOrderModal(false)}
            size="medium"
          >
            <Modal.Header
              title="Work Order Details"
              onClose={() => setShowWorkOrderModal(false)}
            />
            <Modal.Content>
              <div className="tenant-sr-detail-page mr-panel-body">
                <div className="tsr-panel-section">
                  <h4 className="tsr-panel-section__title">Status</h4>
                  <StatusBadge
                    status={
                      WO_STATUS_BADGE[
                        request.workOrder.status as MRWorkOrderStatus
                      ]
                    }
                  >
                    {
                      WO_STATUS_LABEL[
                        request.workOrder.status as MRWorkOrderStatus
                      ]
                    }
                  </StatusBadge>
                </div>

                <div className="tsr-panel-section">
                  <h4 className="tsr-panel-section__title">Scope of Work</h4>
                  <p className="tsr-description-text">
                    {typeof request.workOrder.scope === "object"
                      ? request.workOrder.scope.text
                      : request.workOrder.scope}
                  </p>
                </div>

                <div className="tsr-panel-section">
                  <h4 className="tsr-panel-section__title">Details</h4>
                  <div className="tsr-detail-grid">
                    <div className="tsr-detail-block">
                      <span className="tsr-detail-label">
                        <i className="bx bx-dollar" /> Estimated Cost
                      </span>
                      <span className="tsr-detail-value">
                        {centsToDisplay(request.workOrder.estimatedCostInCents)}
                      </span>
                    </div>
                    <div className="tsr-detail-block">
                      <span className="tsr-detail-label">
                        <i className="bx bx-calendar" /> Submitted
                      </span>
                      <span className="tsr-detail-value">
                        {fmtDate(request.workOrder.submittedAt)}
                      </span>
                    </div>
                    {request.workOrder.reviewedAt && (
                      <div className="tsr-detail-block">
                        <span className="tsr-detail-label">
                          <i className="bx bx-check-circle" /> Reviewed
                        </span>
                        <span className="tsr-detail-value">
                          {fmtDate(request.workOrder.reviewedAt)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {request.workOrder.notes && (
                  <div className="tsr-panel-section">
                    <h4 className="tsr-panel-section__title">Vendor Notes</h4>
                    <p className="tsr-description-text">
                      {request.workOrder.notes}
                    </p>
                  </div>
                )}

                {request.workOrder.rejectionReason && (
                  <div className="tsr-invoice-rejection">
                    <i className="bx bx-info-circle" />
                    <span>
                      <strong>Rejection reason:</strong>{" "}
                      {request.workOrder.rejectionReason}
                    </span>
                  </div>
                )}

                {(request.workOrder.lineItems?.length ?? 0) > 0 && (
                  <div className="tsr-panel-section">
                    <h4 className="tsr-panel-section__title">Line Items</h4>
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
                              {centsToDisplay(
                                request.workOrder.estimatedCostInCents
                              )}
                            </strong>
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            </Modal.Content>
            <Modal.Footer>
              <Button
                label="Close"
                className="btn btn-outline"
                onClick={() => setShowWorkOrderModal(false)}
              />
            </Modal.Footer>
          </Modal>
        )}

        {/* Cancel Modal */}
        <Modal
          isOpen={showCancelModal}
          onClose={() => {
            setShowCancelModal(false);
            setCancelReason("");
          }}
          size="small"
        >
          <Modal.Header
            title="Cancel Service Request"
            onClose={() => {
              setShowCancelModal(false);
              setCancelReason("");
            }}
          />
          <Modal.Content>
            <p className="modal-body-text">
              Are you sure you want to cancel this service request? This cannot
              be undone.
            </p>
            <div className="tsr-cancel-reason">
              <label className="form-label">Reason (optional)</label>
              <TextArea
                id="cancelReason"
                name="cancelReason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Let us know why you're cancelling…"
                rows={3}
              />
            </div>
          </Modal.Content>
          <Modal.Footer>
            <div className="mr-panel-actions">
              <Button
                label="Keep Request"
                className="btn btn-outline"
                onClick={() => {
                  setShowCancelModal(false);
                  setCancelReason("");
                }}
              />
              <Button
                label="Cancel Request"
                className="btn btn-danger"
                onClick={handleConfirmCancel}
              />
            </div>
          </Modal.Footer>
        </Modal>
        {/* Pay Now Modal */}
        <PayConfirmModal
          payment={confirmPayment}
          paymentMethod={paymentMethod}
          currency={linkedPayment?.currency ?? "usd"}
          isOpen={!!confirmPayment}
          onClose={() => setConfirmPayment(null)}
          onConfirm={handleConfirmPay}
          onPayWithCard={() =>
            confirmPayment && handlePayWithCard(confirmPayment.pytuid)
          }
          isProcessing={isPayingCharge}
          isRedirecting={isRedirecting}
        />

        {/* Feedback Modal */}
        <TenantFeedbackModal
          isOpen={showFeedbackModal}
          onClose={() => setShowFeedbackModal(false)}
          onSubmit={submitFeedback}
          isSubmitting={isSubmittingFeedback}
        />
      </div>
    </div>
  );
}
