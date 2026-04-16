"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useState, useMemo, use } from "react";
import { Timeline } from "@components/Timeline";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { ImageGallery } from "@components/ImageGallery";
import type { TimelineItem } from "@components/Timeline";
import type { MediaItem } from "@components/ImageGallery";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { TextArea, Button, Modal } from "@components/FormElements";
import type { StatusBadgeProps } from "@components/Badge/StatusBadge";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  MRAvailabilityWindow,
  MaintenanceRequest,
  MRWorkOrderStatus,
  MRCategory,
  MRPriority,
  MRStatus,
  MRMedia,
} from "@interfaces/maintenanceRequest.interface";

import { useTenantServiceRequest } from "../hooks";

// ── Local types ───────────────────────────────────────────────────────────────

interface NoteEntry {
  id: string;
  authorName: string;
  authorRole: "tenant" | "pm" | "vendor";
  content: string;
  createdAt: string;
}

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

const AVAILABILITY_LABEL: Record<MRAvailabilityWindow, string> = {
  morning: "Morning (8am–12pm)",
  afternoon: "Afternoon (12pm–5pm)",
  evening: "Evening (5pm–8pm)",
  all_day: "All Day",
  weekdays_only: "Weekdays Only",
  weekends_only: "Weekends Only",
};

const PRIORITY_LABEL: Record<MRPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};

const ROLE_LABEL: Record<NoteEntry["authorRole"], string> = {
  tenant: "Tenant",
  pm: "Property Manager",
  vendor: "Vendor",
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDate(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function centsToDisplay(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    cents / 100
  );
}

function buildTimeline(r: MaintenanceRequest): TimelineItem[] {
  const items: TimelineItem[] = [
    { date: fmtDate(r.createdAt), title: "Request Submitted", completed: true },
  ];
  if (r.status !== "pending") {
    items.push({
      date: fmtDate(r.updatedAt),
      title: "Request Received",
      completed: true,
    });
  }
  if (r.assignedAt) {
    items.push({
      date: fmtDate(r.assignedAt),
      title: "Vendor Assigned",
      desc: r.vendorName ?? undefined,
      completed: true,
    });
  }
  if (r.workOrder) {
    items.push({
      date: fmtDate(r.workOrder.submittedAt),
      title: "Work Order Submitted",
      completed: true,
    });
    if (r.workOrder.status === "approved") {
      items.push({
        date: fmtDate(r.workOrder.reviewedAt),
        title: "Work Order Approved",
        completed: true,
      });
    }
    if (r.workOrder.status === "rejected") {
      items.push({
        date: fmtDate(r.workOrder.reviewedAt),
        title: "Work Order Rejected",
        completed: true,
      });
    }
  }
  if (["in_progress", "completed"].includes(r.status)) {
    items.push({ date: "—", title: "Work In Progress", completed: true });
  }
  if (r.completedAt) {
    items.push({
      date: fmtDate(r.completedAt),
      title: "Work Completed",
      completed: true,
    });
  }
  if (r.status === "cancelled") {
    items.push({
      date: fmtDate(r.updatedAt),
      title: "Request Cancelled",
      completed: true,
    });
    return items;
  }
  if (!["completed", "cancelled"].includes(r.status)) {
    if (!r.vendorId) {
      items.push({ date: "—", title: "Awaiting Assignment", completed: false });
    }
    if (!["in_progress", "completed"].includes(r.status)) {
      items.push({ date: "—", title: "Work Scheduled", completed: false });
    }
    items.push({ date: "—", title: "Completion", completed: false });
  }
  return items;
}

const VIDEO_EXT_RE = /\.(mp4|webm|mov|avi|mkv|ogv)(\?.*)?$/i;

function mrMediaToMediaItem(media: MRMedia[]): MediaItem[] {
  return media.map((m) => ({
    url: m.url,
    type: VIDEO_EXT_RE.test(m.url) ? ("video" as const) : ("image" as const),
    filename: m.filename ?? m.url.split("/").pop(),
    uploadedAt: m.uploadedAt,
  }));
}

// ── Work order helpers ────────────────────────────────────────────────────────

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

// ── Mock communication notes ──────────────────────────────────────────────────

const MOCK_NOTES: Record<string, NoteEntry[]> = {
  "MR-ABC123XY": [
    {
      id: "note-1",
      authorName: "Sarah Johnson",
      authorRole: "pm",
      content:
        "We've dispatched Joe's Plumbing. They will contact you to confirm the April 10th appointment window.",
      createdAt: "2026-03-22T10:00:00Z",
    },
    {
      id: "note-2",
      authorName: "Marcus Webb",
      authorRole: "tenant",
      content: "Thanks! I'll be available from 8am onward that day.",
      createdAt: "2026-03-22T11:30:00Z",
    },
    {
      id: "note-3",
      authorName: "Joe's Plumbing",
      authorRole: "vendor",
      content:
        "We'll arrive on April 10 between 9–10am. Please ensure the water shutoff valve under the sink is accessible.",
      createdAt: "2026-03-23T09:00:00Z",
    },
  ],
  "MR-MNO345EF": [
    {
      id: "note-4",
      authorName: "Sarah Johnson",
      authorRole: "pm",
      content:
        "Work is now complete. Please review the completion notes and let us know if anything needs follow-up.",
      createdAt: "2026-03-14T16:00:00Z",
    },
  ],
};

// ── Mock requests (tenant-facing — matches tenant list mruids) ────────────────

const MAX_VISIBLE_THUMBS = 4;
interface TenantSRDetailPageProps {
  params: Promise<{ uid: string; mruid: string }>;
}

export default function TenantSRDetailPage({
  params,
}: TenantSRDetailPageProps) {
  const { uid, mruid } = use(params);
  const router = useRouter();
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";
  const backUrl = `/tenants/${uid}/service-requests`;

  const { request, isLoading, cancelRequest } = useTenantServiceRequest(
    cuid,
    mruid
  );

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showWorkOrderModal, setShowWorkOrderModal] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  const [showViewNoteModal, setShowViewNoteModal] = useState(false);
  const [selectedNote, setSelectedNote] = useState<NoteEntry | null>(null);
  const [noteText, setNoteText] = useState("");
  const [notes, setNotes] = useState<NoteEntry[]>(
    () => MOCK_NOTES[mruid] ?? []
  );

  const mediaItems = useMemo<MediaItem[]>(
    () => mrMediaToMediaItem(request?.media ?? []),
    [request?.media]
  );

  const timeline = useMemo<TimelineItem[]>(
    () => (request ? buildTimeline(request) : []),
    [request]
  );

  const canCancel = request && ["pending", "open"].includes(request.status);

  const noteColumns: TableColumn<NoteEntry>[] = [
    {
      title: "From",
      dataIndex: "authorName",
      width: "22rem",
      render: (_: string, record: NoteEntry) => (
        <div className="tsr-note-author">
          <span className="tsr-note-author-name">{record.authorName}</span>
          <span className={`tsr-note-role tsr-note-role--${record.authorRole}`}>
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
  ];

  const handleAddNote = () => {
    if (!noteText.trim()) return;
    const newNote: NoteEntry = {
      id: `n-${Date.now()}`,
      authorName: "Marcus Webb",
      authorRole: "tenant",
      content: noteText.trim(),
      createdAt: new Date().toISOString(),
    };
    setNotes((prev) => [...prev, newNote]);
    setNoteText("");
    setShowAddNoteModal(false);
  };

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
            onClick={() => router.push(backUrl)}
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
              {canCancel && (
                <Button
                  label="Cancel Request"
                  className="btn btn-danger-outline"
                  icon={<i className="bx bx-x-circle" />}
                  onClick={() => setShowCancelModal(true)}
                />
              )}
              <Button
                label="Back"
                className="btn btn-outline"
                icon={<i className="bx bx-arrow-back" />}
                onClick={() => router.push(backUrl)}
              />
            </div>
          }
        />

        {/* ── Status strip ──────────────────────────────────────────── */}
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
              {CATEGORY_LABEL[request.category]}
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
                    {/* Sub-section: Description */}
                    <div className="tsr-panel-section">
                      <h4 className="tsr-panel-section__title">
                        <i className="bx bx-file-blank" /> Description
                      </h4>
                      <p className="tsr-description-text">
                        {request.description.text}
                      </p>
                    </div>

                    {/* Sub-section: Location & Property */}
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

                    {/* Sub-section: Scheduling */}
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

            {/* Attachments — compact thumbnail grid */}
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

            {/* Completion notes */}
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

            {/* Invoice */}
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
                              ? "completed"
                              : request.invoice.status === "rejected"
                                ? "error"
                                : "warning"
                          }
                        >
                          {request.invoice.status === "approved"
                            ? "Approved"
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

          {/* Right sidebar */}
          <div className="tsr-sidebar">
            {/* Progress timeline */}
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

            {/* Vendor assignment */}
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
                          {request.scheduledDate && (
                            <span className="tsr-vendor-date">
                              <i className="bx bx-calendar-check" />
                              Scheduled: {fmtDate(request.scheduledDate)}
                            </span>
                          )}
                        </div>
                      </div>
                      {request.assignedTechnician && (
                        <div className="tsr-technician-card">
                          <div className="tsr-technician-card__header">
                            <i className="bx bx-hard-hat" />
                            <span>Technician on Site</span>
                          </div>
                          <p className="tsr-technician-card__name">
                            {request.assignedTechnician.name}
                          </p>
                          {request.assignedTechnician.phone && (
                            <p className="tsr-technician-card__detail">
                              <i className="bx bx-phone" />{" "}
                              {request.assignedTechnician.phone}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </PanelContent>
                </Panel>
              </PanelsWrapper>
            )}

            {/* Work order */}
            {request.workOrder && (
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
                          status={WO_STATUS_BADGE[request.workOrder.status]}
                        >
                          {WO_STATUS_LABEL[request.workOrder.status]}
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
            )}
          </div>
        </div>

        {/* ── Modals ────────────────────────────────────────────────────── */}

        {/* Gallery */}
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
            <ImageGallery mediaItems={mediaItems} title="Attachments" />
          </Modal.Content>
        </Modal>

        {/* Add Note */}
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

        {/* View Note */}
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

        {/* Work Order Details */}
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
                {/* Status */}
                <div className="tsr-panel-section">
                  <h4 className="tsr-panel-section__title">Status</h4>
                  <StatusBadge
                    status={WO_STATUS_BADGE[request.workOrder.status]}
                  >
                    {WO_STATUS_LABEL[request.workOrder.status]}
                  </StatusBadge>
                </div>

                {/* Scope */}
                <div className="tsr-panel-section">
                  <h4 className="tsr-panel-section__title">Scope of Work</h4>
                  <p className="tsr-description-text">
                    {request.workOrder.scope}
                  </p>
                </div>

                {/* Details */}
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

                {/* Vendor notes */}
                {request.workOrder.notes && (
                  <div className="tsr-panel-section">
                    <h4 className="tsr-panel-section__title">Vendor Notes</h4>
                    <p className="tsr-description-text">
                      {request.workOrder.notes}
                    </p>
                  </div>
                )}

                {/* Rejection */}
                {request.workOrder.rejectionReason && (
                  <div className="tsr-invoice-rejection">
                    <i className="bx bx-info-circle" />
                    <span>
                      <strong>Rejection reason:</strong>{" "}
                      {request.workOrder.rejectionReason}
                    </span>
                  </div>
                )}

                {/* Line items */}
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

        {/* Cancel Request */}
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
                onClick={() => {
                  cancelRequest({ reason: cancelReason });
                  setShowCancelModal(false);
                  setCancelReason("");
                }}
              />
            </div>
          </Modal.Footer>
        </Modal>
      </div>
    </div>
  );
}
