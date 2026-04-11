"use client";

import { useRouter } from "next/navigation";
import { Timeline } from "@components/Timeline";
import { StatusBadge } from "@components/Badge";
import { Modal } from "@components/FormElements";
import { PriorityBadge } from "@components/Badge";
import React, { useState, useMemo, use } from "react";
import { PageHeader } from "@components/PageElements";
import type { TimelineItem } from "@components/Timeline";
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
  MRWorkOrder,
  MRCategory,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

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
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

function buildTimeline(r: MaintenanceRequest): TimelineItem[] {
  const items: TimelineItem[] = [
    { date: fmtDate(r.createdAt), title: "Request Submitted", completed: true },
  ];
  if (r.assignedAt) {
    items.push({ date: fmtDate(r.assignedAt), title: "Assigned to You", completed: true });
  }
  if (r.workOrder) {
    items.push({ date: fmtDate(r.workOrder.submittedAt), title: "Work Order Submitted", completed: true });
    if (r.workOrder.status === "approved") {
      items.push({ date: fmtDate(r.workOrder.reviewedAt), title: "Work Order Approved", completed: true });
    }
    if (r.workOrder.status === "rejected") {
      items.push({ date: fmtDate(r.workOrder.reviewedAt), title: "Work Order Rejected", completed: true });
    }
  }
  if (["in_progress", "completed"].includes(r.status)) {
    items.push({ date: "—", title: "Work In Progress", completed: true });
  }
  if (r.completedAt) {
    items.push({ date: fmtDate(r.completedAt), title: "Completed", completed: true });
  }
  if (!["completed", "cancelled"].includes(r.status)) {
    items.push({ date: "—", title: "Completion", completed: false });
  }
  return items;
}

// ── Status helpers ────────────────────────────────────────────────────────────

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

const WO_STATUS_BADGE: Record<MRWorkOrderStatus, "warning" | "completed" | "inactive"> = {
  pending_review: "warning",
  approved: "completed",
  rejected: "inactive",
};

const WO_STATUS_LABEL: Record<MRWorkOrderStatus, string> = {
  pending_review: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
};

// ── Mock data — one request per WO state ─────────────────────────────────────

const VENDOR_MOCK_REQUESTS: Record<string, MaintenanceRequest> = {
  // ① No work order yet — vendor should fill in the form
  "MR-PQR678GH": {
    _id: "doc-pqr",
    id: "doc-pqr",
    mruid: "MR-PQR678GH",
    cuid: "cuid-001",
    title: "Broken garage door spring",
    description: {
      text: "The garage door spring snapped and the door will not open. Vehicle is trapped inside. Requires immediate attention.",
    },
    locationDescription: "Attached garage, Unit 7A",
    category: "structural",
    priority: "urgent",
    status: "assigned",
    permissionToEnter: true,
    hasPets: false,
    isBillable: true,
    propertyId: "prop-3",
    propertyAddress: "77 Birch Lane, Unit 7A",
    vendorId: "ven-001",
    vendorName: "Joe's Plumbing",
    assignedTechnician: { name: "Theo Marsh", phone: "647-555-0341" },
    media: [],
    completionNotes: [],
    assignedAt: "2026-04-01T08:00:00Z",
    scheduledDate: "2026-04-03T09:00:00Z",
    createdAt: "2026-03-31T14:00:00Z",
    updatedAt: "2026-04-01T08:00:00Z",
  },

  // ② Work order submitted — pending PM review
  "MR-ABC123XY": {
    _id: "doc-abc",
    id: "doc-abc",
    mruid: "MR-ABC123XY",
    cuid: "cuid-001",
    title: "Leaking kitchen faucet",
    description: {
      text: "The kitchen faucet has been dripping constantly for over a week. Tried tightening the handle but it didn't help.",
    },
    locationDescription: "Kitchen, main sink",
    category: "plumbing",
    priority: "high",
    status: "assigned",
    permissionToEnter: true,
    hasPets: false,
    isBillable: true,
    propertyId: "prop-1",
    propertyAddress: "123 Main St, Unit 4B",
    vendorId: "ven-001",
    vendorName: "Joe's Plumbing",
    workOrder: {
      status: "pending_review",
      submittedBy: "ven-001",
      scope: "Replace worn cartridge in kitchen faucet. Inspect supply lines and shut-off valves. Replace O-rings and reseal handle.",
      estimatedCostInCents: 18500,
      lineItems: [
        { description: "Cartridge replacement (Delta-compatible)", quantity: 1, unitPriceInCents: 8500, amountInCents: 8500 },
        { description: "Labour — 1.5 hrs", quantity: 1, unitPriceInCents: 10000, amountInCents: 10000 },
      ],
      notes: "Parts sourced from local supplier. Work expected to take 1.5–2 hours.",
      submittedAt: "2026-03-23T09:00:00Z",
    },
    media: [],
    completionNotes: [],
    assignedAt: "2026-03-22T08:00:00Z",
    scheduledDate: "2026-04-10T09:00:00Z",
    createdAt: "2026-03-20T09:00:00Z",
    updatedAt: "2026-03-23T09:00:00Z",
  },

  // ③ Work order approved — vendor can proceed / accept
  "MR-DEF456ZZ": {
    _id: "doc-def",
    id: "doc-def",
    mruid: "MR-DEF456ZZ",
    cuid: "cuid-001",
    title: "Broken HVAC unit — no heat",
    description: {
      text: "HVAC unit in the living area has stopped producing warm air. Fan is running but air output is room temperature.",
    },
    locationDescription: "Living room, wall unit",
    category: "hvac",
    priority: "urgent",
    status: "in_progress",
    permissionToEnter: true,
    hasPets: true,
    isBillable: true,
    propertyId: "prop-2",
    propertyAddress: "55 Oak Avenue, Suite 2",
    vendorId: "ven-002",
    vendorName: "Cool Air Services",
    assignedTechnician: {
      name: "Ray Hollis",
      phone: "416-555-0182",
      email: "ray@coolairservices.com",
    },
    workOrder: {
      status: "approved",
      submittedBy: "ven-002",
      scope: "Replace air filters (x3). Clean evaporator coil. Test heating cycle and verify thermostat calibration.",
      estimatedCostInCents: 42000,
      lineItems: [
        { description: "MERV-13 filters (3-pack)", quantity: 1, unitPriceInCents: 4500, amountInCents: 4500 },
        { description: "Coil cleaning service", quantity: 1, unitPriceInCents: 12500, amountInCents: 12500 },
        { description: "Labour — 2.5 hrs", quantity: 1, unitPriceInCents: 25000, amountInCents: 25000 },
      ],
      notes: "Dog in unit — please secure pet before arrival.",
      submittedAt: "2026-03-24T10:00:00Z",
      reviewedAt: "2026-03-24T15:30:00Z",
      reviewedBy: "user-admin",
    },
    media: [],
    completionNotes: [],
    assignedAt: "2026-03-23T09:00:00Z",
    scheduledDate: "2026-03-25T09:00:00Z",
    createdAt: "2026-03-22T14:30:00Z",
    updatedAt: "2026-03-24T15:30:00Z",
  },

  // ④ Work order rejected — vendor must resubmit
  "MR-VEN789RJ": {
    _id: "doc-ven789",
    id: "doc-ven789",
    mruid: "MR-VEN789RJ",
    cuid: "cuid-001",
    title: "Water stain on ceiling — possible roof leak",
    description: {
      text: "Large brown water stain appeared on the living room ceiling after last week's rain. Drywall feels soft.",
    },
    locationDescription: "Living room ceiling, centre panel",
    category: "structural",
    priority: "urgent",
    status: "assigned",
    permissionToEnter: true,
    hasPets: false,
    isBillable: true,
    propertyId: "prop-1",
    propertyAddress: "123 Main St, Unit 4B",
    vendorId: "ven-004",
    vendorName: "ProRoofing & Waterproofing",
    workOrder: {
      status: "rejected",
      submittedBy: "ven-004",
      scope: "Remove and replace damaged drywall section. Inspect roof decking from attic and apply waterproofing membrane.",
      estimatedCostInCents: 320000,
      rejectionReason: "Estimated cost is too high. Please revise the scope to address the water stain only — roof inspection should be a separate work order.",
      submittedAt: "2026-03-29T08:00:00Z",
      reviewedAt: "2026-03-29T14:30:00Z",
      reviewedBy: "user-admin",
    },
    media: [],
    completionNotes: [],
    assignedAt: "2026-03-28T14:00:00Z",
    createdAt: "2026-03-28T09:00:00Z",
    updatedAt: "2026-03-29T14:30:00Z",
  },
};

// ── Hook ──────────────────────────────────────────────────────────────────────

function useVendorServiceRequest(mruid: string) {
  const [request, setRequest] = useState<MaintenanceRequest | null>(
    VENDOR_MOCK_REQUESTS[mruid] ?? null
  );

  const submitWorkOrder = (payload: SubmitWorkOrderPayload) => {
    const now = new Date().toISOString();
    setRequest((r) =>
      r
        ? {
            ...r,
            workOrder: {
              status: "pending_review",
              submittedBy: "current-vendor",
              scope: payload.scope,
              estimatedCostInCents: payload.estimatedCostInCents,
              lineItems: payload.lineItems,
              notes: payload.notes,
              submittedAt: now,
            } as MRWorkOrder,
            updatedAt: now,
          }
        : r
    );
  };

  const acceptAssignment = () => {
    const now = new Date().toISOString();
    setRequest((r) =>
      r ? { ...r, status: "in_progress" as MRStatus, updatedAt: now } : r
    );
  };

  return { request, isLoading: false, submitWorkOrder, acceptAssignment };
}

// ── VendorWorkOrderPanel ──────────────────────────────────────────────────────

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

  const updateLineItem = (idx: number, field: keyof MRWorkOrderLineItem, value: string) => {
    setLineItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = { ...item, [field]: field === "description" ? value : parseFloat(value) || 0 };
        updated.amountInCents = Math.round(updated.quantity * updated.unitPriceInCents);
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
    setLineItems([{ description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 }]);
  };

  // Read-only: approved or pending review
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
                <span className="info-value">{fmtDate(workOrder.submittedAt)}</span>
              </div>
              {workOrder.reviewedAt && (
                <div className="info-row">
                  <span className="info-label">Reviewed</span>
                  <span className="info-value">{fmtDate(workOrder.reviewedAt)}</span>
                </div>
              )}
            </div>
            {workOrder.notes && <p className="mr-invoice-note">{workOrder.notes}</p>}
            {(workOrder.lineItems?.length ?? 0) > 0 && (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Description</th><th>Qty</th><th>Unit Price</th><th>Amount</th>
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
                      <td colSpan={3}><strong>Estimated Total</strong></td>
                      <td><strong>{centsToDisplay(workOrder.estimatedCostInCents)}</strong></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
            {workOrder.status === "pending_review" && (
              <p className="mr-modal-info">
                <i className="bx bx-info-circle" /> Your work order is awaiting PM review.
                You will be able to accept the assignment once it is approved.
              </p>
            )}
          </div>
        </PanelContent>
      </Panel>
    );
  }

  // Form: no WO or rejected
  const isResubmit = workOrder?.status === "rejected";
  return (
    <Panel variant="alt-2">
      <PanelHeader header={{ title: isResubmit ? "Resubmit Work Order" : "Work Order" }} />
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
              Optionally submit a work order for PM approval before accepting this assignment.
              Include scope, estimated cost, and any line items.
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
              <span className="sr-field-error">Scope must be at least 10 characters</span>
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
                  onChange={(e) => updateLineItem(idx, "description", e.target.value)}
                  placeholder="Description"
                />
                <FormInput
                  id={`wo-line-qty-${idx}`}
                  name={`wo-line-qty-${idx}`}
                  type="number"
                  value={String(item.quantity)}
                  onChange={(e) => updateLineItem(idx, "quantity", e.target.value)}
                  placeholder="Qty"
                />
                <FormInput
                  id={`wo-line-price-${idx}`}
                  name={`wo-line-price-${idx}`}
                  type="number"
                  value={String(item.unitPriceInCents / 100)}
                  onChange={(e) =>
                    updateLineItem(idx, "unitPriceInCents", String(parseFloat(e.target.value) * 100))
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

// ── Page ──────────────────────────────────────────────────────────────────────

interface VendorSRDetailPageProps {
  params: Promise<{ uid: string; mruid: string }>;
}

export default function VendorSRDetailPage({ params }: VendorSRDetailPageProps) {
  const { uid, mruid } = use(params);
  const router = useRouter();
  const backUrl = `/vendors/${uid}/service-requests`;

  const { request, isLoading, submitWorkOrder, acceptAssignment } =
    useVendorServiceRequest(mruid);

  const [showAcceptConfirm, setShowAcceptConfirm] = useState(false);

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
              onClick={() => router.push(backUrl)}
            />
          </div>
        </div>
      </div>
    );
  }

  const woStatus = request.workOrder?.status;
  const canAccept =
    request.status === "assigned" &&
    (!request.workOrder || woStatus === "approved");

  return (
    <div className="page-container">
      <div className="page mr-detail-page">
        <PageHeader
          title=""
          breadcrumbItems={[
            { title: "Dashboard", href: `/vendors/${uid}/dashboard` },
            { title: "Service Requests", href: backUrl },
            { title: request.mruid },
          ]}
        />

        {/* ── Hero header ─────────────────────────────────────── */}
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

          {/* Actions */}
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
              onClick={() => router.push(backUrl)}
            />
          </div>
        </div>

        {/* ── Content ─────────────────────────────────────────── */}
        <div className="tsr-body">
          <div className="tsr-main">
            {/* Request details */}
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
                          <span className="info-value">{CATEGORY_LABEL[request.category]}</span>
                        </div>
                        {request.locationDescription && (
                          <div className="info-row">
                            <span className="info-label">Location</span>
                            <span className="info-value">{request.locationDescription}</span>
                          </div>
                        )}
                        <div className="info-row">
                          <span className="info-label">Permission to Enter</span>
                          <span className="info-value">
                            <span className={request.permissionToEnter ? "mr-access-yes" : "mr-access-no"}>
                              {request.permissionToEnter ? "✓ Granted" : "✗ Not granted"}
                            </span>
                          </span>
                        </div>
                        <div className="info-row">
                          <span className="info-label">Pets on Premises</span>
                          <span className="info-value">
                            <span className={request.hasPets ? "mr-pets-yes" : "mr-access-no"}>
                              {request.hasPets ? "Yes — please be aware" : "No"}
                            </span>
                          </span>
                        </div>
                        {request.scheduledDate && (
                          <div className="info-row">
                            <span className="info-label">Scheduled Date</span>
                            <span className="info-value">{fmtDate(request.scheduledDate)}</span>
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
                            <p className="mr-technician-card__name">{request.assignedTechnician.name}</p>
                            {request.assignedTechnician.phone && (
                              <p className="mr-technician-card__detail">
                                <i className="bx bx-phone" /> {request.assignedTechnician.phone}
                              </p>
                            )}
                            {request.assignedTechnician.email && (
                              <p className="mr-technician-card__detail">
                                <i className="bx bx-envelope" /> {request.assignedTechnician.email}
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

            {/* Work order inline form/view */}
            <div className="flex-row">
              <PanelsWrapper>
                <VendorWorkOrderPanel
                  workOrder={request.workOrder}
                  onSubmit={submitWorkOrder}
                />
              </PanelsWrapper>
            </div>
          </div>

          {/* Sidebar */}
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

        {/* Accept confirmation */}
        <Modal
          isOpen={showAcceptConfirm}
          onClose={() => setShowAcceptConfirm(false)}
          title="Accept Assignment"
          size="small"
          footer={
            <div className="mr-panel-actions">
              <Button
                label="Cancel"
                className="btn btn-outline"
                onClick={() => setShowAcceptConfirm(false)}
              />
              <Button
                label="Accept"
                className="btn btn-primary"
                onClick={() => {
                  acceptAssignment();
                  setShowAcceptConfirm(false);
                }}
              />
            </div>
          }
        >
          <p className="modal-body-text">
            Confirm you are accepting this assignment. Status will move to In Progress.
          </p>
        </Modal>
      </div>
    </div>
  );
}
