"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import type { TimelineItem } from "@components/Timeline";
import type {
  SubmitWorkOrderPayload,
  MRWorkOrderLineItem,
  MaintenanceRequest,
  MRWorkOrder,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

const fmt = (d?: string | null) => formatDate(d, { displayFormat: "shortMonth" });

export function buildTimeline(r: MaintenanceRequest): TimelineItem[] {
  const items: TimelineItem[] = [
    { date: fmt(r.createdAt), title: "Request Submitted", completed: true },
  ];
  if (r.assignedAt) {
    items.push({
      date: fmt(r.assignedAt),
      title: "Assigned to You",
      completed: true,
    });
  }
  if (r.workOrder) {
    items.push({
      date: fmt(r.workOrder.submittedAt),
      title: "Work Order Submitted",
      completed: true,
    });
    if (r.workOrder.status === "approved") {
      items.push({
        date: fmt(r.workOrder.reviewedAt),
        title: "Work Order Approved",
        completed: true,
      });
    }
    if (r.workOrder.status === "rejected") {
      items.push({
        date: fmt(r.workOrder.reviewedAt),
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
      date: fmt(r.completedAt),
      title: "Completed",
      completed: true,
    });
  }
  if (!["completed", "cancelled"].includes(r.status)) {
    items.push({ date: "—", title: "Completion", completed: false });
  }
  return items;
}

export { formatCurrency as centsToDisplay };

const VENDOR_MOCK_REQUESTS: Record<string, MaintenanceRequest> = {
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
      scope:
        "Replace worn cartridge in kitchen faucet. Inspect supply lines and shut-off valves. Replace O-rings and reseal handle.",
      estimatedCostInCents: 18500,
      lineItems: [
        {
          description: "Cartridge replacement (Delta-compatible)",
          quantity: 1,
          unitPriceInCents: 8500,
          amountInCents: 8500,
        },
        {
          description: "Labour — 1.5 hrs",
          quantity: 1,
          unitPriceInCents: 10000,
          amountInCents: 10000,
        },
      ],
      notes:
        "Parts sourced from local supplier. Work expected to take 1.5–2 hours.",
      submittedAt: "2026-03-23T09:00:00Z",
    },
    media: [],
    completionNotes: [],
    assignedAt: "2026-03-22T08:00:00Z",
    scheduledDate: "2026-04-10T09:00:00Z",
    createdAt: "2026-03-20T09:00:00Z",
    updatedAt: "2026-03-23T09:00:00Z",
  },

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
      scope:
        "Replace air filters (x3). Clean evaporator coil. Test heating cycle and verify thermostat calibration.",
      estimatedCostInCents: 42000,
      lineItems: [
        {
          description: "MERV-13 filters (3-pack)",
          quantity: 1,
          unitPriceInCents: 4500,
          amountInCents: 4500,
        },
        {
          description: "Coil cleaning service",
          quantity: 1,
          unitPriceInCents: 12500,
          amountInCents: 12500,
        },
        {
          description: "Labour — 2.5 hrs",
          quantity: 1,
          unitPriceInCents: 25000,
          amountInCents: 25000,
        },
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
      scope:
        "Remove and replace damaged drywall section. Inspect roof decking from attic and apply waterproofing membrane.",
      estimatedCostInCents: 320000,
      rejectionReason:
        "Estimated cost is too high. Please revise the scope to address the water stain only — roof inspection should be a separate work order.",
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

export function useWorkOrderForm(
  onSubmit: (payload: SubmitWorkOrderPayload) => void,
) {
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
    value: string,
  ) => {
    setLineItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = {
          ...item,
          [field]: field === "description" ? value : parseFloat(value) || 0,
        };
        updated.amountInCents = Math.round(
          updated.quantity * updated.unitPriceInCents,
        );
        return updated;
      }),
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

  return {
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
  };
}

export function useVendorServiceRequestDetailLogic(
  cuid: string,
  uid: string,
  mruid: string,
) {
  const router = useRouter();
  const backUrl = `/vendors/${cuid}/${uid}/service-requests`;

  const [request, setRequest] = useState<MaintenanceRequest | null>(
    VENDOR_MOCK_REQUESTS[mruid] ?? null,
  );

  const [showAcceptConfirm, setShowAcceptConfirm] = useState(false);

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
        : r,
    );
  };

  const acceptAssignment = () => {
    const now = new Date().toISOString();
    setRequest((r) =>
      r ? { ...r, status: "in_progress" as MRStatus, updatedAt: now } : r,
    );
  };

  const woStatus = request?.workOrder?.status;
  const canAccept =
    request?.status === "assigned" &&
    (!request.workOrder || woStatus === "approved");

  const handleBack = () => router.push(backUrl);
  const handleAcceptConfirm = () => {
    acceptAssignment();
    setShowAcceptConfirm(false);
  };

  return {
    cuid,
    uid,
    mruid,
    backUrl,
    request,
    isLoading: false,
    canAccept,
    woStatus,
    showAcceptConfirm,
    setShowAcceptConfirm,
    submitWorkOrder,
    acceptAssignment,
    handleBack,
    handleAcceptConfirm,
  };
}
