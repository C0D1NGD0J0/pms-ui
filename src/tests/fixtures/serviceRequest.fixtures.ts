/**
 * Comprehensive test fixtures for Service Request flows.
 *
 * Covers every SR status, work order state (pending/approved/rejected + history),
 * invoice state (pending/approved/rejected + scanned attachment), tenant feedback,
 * AI analysis, and edge cases.
 *
 * Usage:
 *   import { SR_FIXTURES } from "@tests/fixtures/serviceRequest.fixtures";
 *   const request = SR_FIXTURES.inProgressWithApprovedWorkOrder;
 */

import type {
  InvoiceExtractionResult,
  MaintenanceRequest,
  MRInvoiceLineItem,
  MRCompletionNote,
  MRWorkOrder,
  MRInvoice,
  MRMedia,
} from "@interfaces/maintenanceRequest.interface";

// ── Shared IDs ───────────────────────────────────────────────────────────────

const IDS = {
  cuid: "CLIENT-001",
  mruid: "MR-PLB-2026-001",
  propertyId: "prop-6820a1b2c3d4e5f6",
  propertyUnitId: "unit-7930b2c3d4e5f6a7",
  tenantId: "user-tenant-001",
  vendorId: "user-vendor-001",
  pmId: "user-pm-001",
  staffId: "user-staff-001",
  technicianId: "user-tech-001",
  invoiceId: "INV-2026-0042",
};

// ── Reusable building blocks ─────────────────────────────────────────────────

const BASE_MEDIA: MRMedia[] = [
  {
    _id: "media-001",
    url: "https://cdn.example.com/sr/leak-photo-1.jpg",
    key: "maintenance/MR-PLB-2026-001/leak-photo-1.jpg",
    status: "active",
    uploadedBy: IDS.tenantId,
    uploadedAt: "2026-04-20T09:15:00Z",
    filename: "leak-photo-1.jpg",
    description: "Water pooling under kitchen sink",
  },
  {
    _id: "media-002",
    url: "https://cdn.example.com/sr/leak-photo-2.jpg",
    key: "maintenance/MR-PLB-2026-001/leak-photo-2.jpg",
    status: "active",
    uploadedBy: IDS.tenantId,
    uploadedAt: "2026-04-20T09:16:00Z",
    filename: "leak-photo-2.jpg",
    description: "Close-up of corroded pipe joint",
  },
];

const WORK_ORDER_LINE_ITEMS: MRInvoiceLineItem[] = [
  {
    description: "Faucet cartridge (Moen 1225)",
    quantity: 1,
    unitPriceInCents: 4500,
    amountInCents: 4500,
  },
  {
    description: "Braided supply line",
    quantity: 2,
    unitPriceInCents: 1200,
    amountInCents: 2400,
  },
  {
    description: "Labor — plumbing repair (2 hrs)",
    quantity: 2,
    unitPriceInCents: 8500,
    amountInCents: 17000,
  },
];

const INVOICE_LINE_ITEMS: MRInvoiceLineItem[] = [
  {
    description: "Faucet cartridge (Moen 1225)",
    quantity: 1,
    unitPriceInCents: 4500,
    amountInCents: 4500,
  },
  {
    description: 'Braided supply line 3/8" x 16"',
    quantity: 2,
    unitPriceInCents: 1200,
    amountInCents: 2400,
  },
  {
    description: "Labor — plumbing repair",
    quantity: 2,
    unitPriceInCents: 8500,
    amountInCents: 17000,
  },
  {
    description: "Service call fee",
    quantity: 1,
    unitPriceInCents: 5000,
    amountInCents: 5000,
  },
];

const COMPLETION_NOTES: MRCompletionNote[] = [
  {
    _id: "note-001",
    author: IDS.vendorId,
    note: "Replaced corroded faucet cartridge and both supply lines. Tested for leaks — all clear. Cleaned up work area.",
    createdAt: "2026-04-28T16:30:00Z",
  },
  {
    _id: "note-002",
    author: IDS.pmId,
    note: "Confirmed with tenant — no more leaking. Work looks good.",
    createdAt: "2026-04-29T10:00:00Z",
  },
];

// ── Work Orders ──────────────────────────────────────────────────────────────

export const WORK_ORDERS = {
  pendingReview: {
    status: "pending_review",
    submittedBy: IDS.vendorId,
    scope: {
      text: "Replace corroded faucet cartridge and supply lines under kitchen sink. Will shut off water supply, remove old cartridge, install new Moen 1225, replace both supply lines, and test for leaks.",
      html: "<p>Replace corroded faucet cartridge and supply lines under kitchen sink.</p><ul><li>Shut off water supply</li><li>Remove old cartridge</li><li>Install new Moen 1225</li><li>Replace both supply lines</li><li>Test for leaks</li></ul>",
    },
    estimatedCostInCents: 23900,
    lineItems: WORK_ORDER_LINE_ITEMS,
    notes: "Will need access to unit. Estimated 2 hours.",
    submittedAt: "2026-04-23T10:00:00Z",
  } as MRWorkOrder,

  approved: {
    status: "approved",
    submittedBy: IDS.vendorId,
    reviewedBy: IDS.pmId,
    scope: {
      text: "Replace corroded faucet cartridge and supply lines under kitchen sink.",
      html: "<p>Replace corroded faucet cartridge and supply lines under kitchen sink.</p>",
    },
    estimatedCostInCents: 23900,
    lineItems: WORK_ORDER_LINE_ITEMS,
    notes: "Will need access to unit. Estimated 2 hours.",
    submittedAt: "2026-04-23T10:00:00Z",
    reviewedAt: "2026-04-23T14:30:00Z",
  } as MRWorkOrder,

  rejected: {
    status: "rejected",
    submittedBy: IDS.vendorId,
    reviewedBy: IDS.pmId,
    scope: {
      text: "Replace entire kitchen faucet assembly and re-plumb supply lines.",
    },
    estimatedCostInCents: 65000,
    lineItems: [
      {
        description: "Kitchen faucet assembly (Delta)",
        quantity: 1,
        unitPriceInCents: 35000,
        amountInCents: 35000,
      },
      {
        description: "Labor — full faucet replacement (3 hrs)",
        quantity: 3,
        unitPriceInCents: 10000,
        amountInCents: 30000,
      },
    ],
    notes: "Full replacement recommended.",
    rejectionReason:
      "Scope is too broad — tenant only reported a leak, not a full faucet failure. Please revise to cartridge replacement only and resubmit.",
    submittedAt: "2026-04-22T09:00:00Z",
    reviewedAt: "2026-04-22T15:00:00Z",
  } as MRWorkOrder,

  rejectedVague: {
    status: "rejected",
    submittedBy: IDS.vendorId,
    reviewedBy: IDS.pmId,
    scope: { text: "Fix the plumbing issue." },
    estimatedCostInCents: 50000,
    rejectionReason:
      "Scope is too vague — please provide specific details on what needs to be repaired, parts required, and itemized cost breakdown.",
    submittedAt: "2026-04-21T11:00:00Z",
    reviewedAt: "2026-04-21T16:00:00Z",
  } as MRWorkOrder,
};

// ── Invoices ─────────────────────────────────────────────────────────────────

export const INVOICES = {
  pending: {
    invuid: IDS.invoiceId,
    submittedBy: IDS.vendorId,
    submittedAt: "2026-04-29T09:00:00Z",
    amountInCents: 28900,
    currency: "USD",
    description:
      "Kitchen sink faucet repair — replaced cartridge and supply lines",
    status: "pending",
    source: "manual",
    lineItems: INVOICE_LINE_ITEMS,
  } as MRInvoice,

  pendingWithAttachment: {
    invuid: IDS.invoiceId,
    submittedBy: IDS.vendorId,
    submittedAt: "2026-04-29T09:00:00Z",
    amountInCents: 28900,
    currency: "USD",
    description:
      "Kitchen sink faucet repair — replaced cartridge and supply lines",
    status: "pending",
    source: "manual",
    lineItems: INVOICE_LINE_ITEMS,
    attachmentUrl: "https://cdn.example.com/invoices/scan-receipt-001.pdf",
    attachmentKey: "invoices/scan-receipt-001.pdf",
  } as MRInvoice,

  pendingFromQuickBooks: {
    invuid: "INV-2026-0043",
    submittedBy: IDS.vendorId,
    submittedAt: "2026-04-29T10:00:00Z",
    amountInCents: 28900,
    currency: "USD",
    description: "Plumbing repair — kitchen sink",
    status: "pending",
    source: "quickbooks",
    externalInvoiceId: "QBO-INV-9821",
    externalInvoiceUrl: "https://app.qbo.intuit.com/app/invoice?txnId=9821",
    lineItems: INVOICE_LINE_ITEMS,
  } as MRInvoice,

  approved: {
    invuid: IDS.invoiceId,
    submittedBy: IDS.vendorId,
    submittedAt: "2026-04-29T09:00:00Z",
    amountInCents: 28900,
    currency: "USD",
    description:
      "Kitchen sink faucet repair — replaced cartridge and supply lines",
    status: "approved",
    source: "manual",
    lineItems: INVOICE_LINE_ITEMS,
    reviewedBy: IDS.pmId,
    reviewedAt: "2026-04-30T11:00:00Z",
  } as MRInvoice,

  approvedBillable: {
    invuid: IDS.invoiceId,
    submittedBy: IDS.vendorId,
    submittedAt: "2026-04-29T09:00:00Z",
    amountInCents: 28900,
    currency: "USD",
    description:
      "Kitchen sink faucet repair — replaced cartridge and supply lines",
    status: "approved",
    source: "manual",
    lineItems: INVOICE_LINE_ITEMS,
    reviewedBy: IDS.pmId,
    reviewedAt: "2026-04-30T11:00:00Z",
    vendorPayoutStatus: "pending",
  } as MRInvoice,

  approvedAndPaid: {
    invuid: IDS.invoiceId,
    submittedBy: IDS.vendorId,
    submittedAt: "2026-04-29T09:00:00Z",
    amountInCents: 28900,
    currency: "USD",
    description:
      "Kitchen sink faucet repair — replaced cartridge and supply lines",
    status: "approved",
    source: "manual",
    lineItems: INVOICE_LINE_ITEMS,
    reviewedBy: IDS.pmId,
    reviewedAt: "2026-04-30T11:00:00Z",
    vendorPayoutStatus: "paid",
    vendorPaidAt: "2026-05-02T14:00:00Z",
  } as MRInvoice,

  rejected: {
    invuid: "INV-2026-0041",
    submittedBy: IDS.vendorId,
    submittedAt: "2026-04-28T15:00:00Z",
    amountInCents: 45000,
    currency: "USD",
    description: "Plumbing work — kitchen sink repair",
    status: "rejected",
    source: "manual",
    lineItems: [
      {
        description: "Parts and labor",
        quantity: 1,
        unitPriceInCents: 45000,
        amountInCents: 45000,
      },
    ],
    reviewedBy: IDS.pmId,
    reviewedAt: "2026-04-29T08:00:00Z",
    rejectionReason:
      "Invoice amount ($450) significantly exceeds the approved work order estimate ($239). Please provide an itemized breakdown or resubmit with corrected amount.",
  } as MRInvoice,
};

// ── AI Invoice Scan Results ──────────────────────────────────────────────────

export const AI_SCAN_RESULTS = {
  highConfidence: {
    description:
      "Plumbing repair — kitchen faucet cartridge replacement and supply line renewal",
    amountInCents: 28900,
    currency: "USD",
    lineItems: INVOICE_LINE_ITEMS,
    vendorName: "Joe's Plumbing & Heating",
    invoiceNumber: "JP-2026-0142",
    invoiceDate: "2026-04-28",
    confidence: 0.95,
  } as InvoiceExtractionResult,

  mediumConfidence: {
    description: "Plumbing repair service",
    amountInCents: 28900,
    currency: "USD",
    lineItems: [
      {
        description: "Parts and labor",
        quantity: 1,
        unitPriceInCents: 28900,
        amountInCents: 28900,
      },
    ],
    vendorName: "Joe's Plumbing",
    confidence: 0.72,
  } as InvoiceExtractionResult,

  lowConfidence: {
    description: "Repair work",
    amountInCents: 29000,
    currency: "USD",
    lineItems: [],
    confidence: 0.38,
  } as InvoiceExtractionResult,

  handwrittenReceipt: {
    description: "Faucet fix — parts + labor",
    amountInCents: 25000,
    currency: "USD",
    lineItems: [
      {
        description: "Cartridge",
        quantity: 1,
        unitPriceInCents: 5000,
        amountInCents: 5000,
      },
      {
        description: "Labor 2hr",
        quantity: 1,
        unitPriceInCents: 20000,
        amountInCents: 20000,
      },
    ],
    invoiceDate: "2026-04-28",
    confidence: 0.61,
  } as InvoiceExtractionResult,
};

// ── Full Service Requests (every status) ─────────────────────────────────────

const BASE_REQUEST: MaintenanceRequest = {
  _id: "doc-6820a1b2c3d4e5f6",
  id: "doc-6820a1b2c3d4e5f6",
  mruid: IDS.mruid,
  cuid: IDS.cuid,
  title: "Kitchen sink leaking",
  description: {
    text: "Water is leaking from under the kitchen sink, pooling on the floor. The leak seems to come from the faucet connection. It gets worse when the hot water is running.",
    html: "<p>Water is leaking from under the kitchen sink, pooling on the floor. The leak seems to come from the faucet connection. It gets worse when the hot water is running.</p>",
  },
  category: "plumbing",
  priority: "high",
  status: "pending",
  permissionToEnter: true,
  hasPet: false,
  isBillable: true,
  propertyId: IDS.propertyId,
  propertyUnit: { unitNumber: "2B", puid: IDS.propertyUnitId },
  tenantId: IDS.tenantId,
  locationDescription: "Kitchen — under the sink, left side",
  availabilityInfo: {
    preferredDate: "2026-04-25",
    options: ["morning", "afternoon"],
  },
  media: BASE_MEDIA,
  completionNotes: [],
  createdAt: "2026-04-20T09:15:00Z",
  updatedAt: "2026-04-20T09:15:00Z",
  tenantName: "Marcus Webb",
  propertyAddress: "1247 Elm Street, Unit 3B, Springfield, IL 62704",
};

export const SR_FIXTURES = {
  // ── Pending (tenant just submitted, awaiting PM review) ────────────────────
  pending: {
    ...BASE_REQUEST,
    status: "pending",
    aiAnalysis: {
      suggestedCategory: "plumbing",
      suggestedPriority: "high",
      confidence: 0.94,
      reasoning:
        "Active water leak from plumbing fixture with potential for floor damage — classified as high-priority plumbing.",
      processedAt: "2026-04-20T09:15:30Z",
      modelUsed: "claude-haiku-4-5",
    },
  } as MaintenanceRequest,

  // ── Open (PM reviewed, ready for vendor assignment) ────────────────────────
  open: {
    ...BASE_REQUEST,
    status: "open",
    updatedAt: "2026-04-20T14:00:00Z",
  } as MaintenanceRequest,

  // ── Assigned (vendor assigned, awaiting acceptance) ────────────────────────
  assigned: {
    ...BASE_REQUEST,
    status: "assigned",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    scheduledDate: "2026-04-25T09:00:00Z",
    estimatedCost: 250,
    vendorName: "Joe's Plumbing & Heating",
    updatedAt: "2026-04-21T10:00:00Z",
  } as MaintenanceRequest,

  // ── In Progress — work order pending review ────────────────────────────────
  inProgressWorkOrderPending: {
    ...BASE_REQUEST,
    status: "in_progress",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    scheduledDate: "2026-04-25T09:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.pendingReview,
    assignedTechnician: {
      userId: IDS.technicianId,
      name: "Mike Rivera",
      phone: "+1 (555) 234-5678",
      email: "mike@joesplumbing.com",
    },
    updatedAt: "2026-04-23T10:00:00Z",
  } as MaintenanceRequest,

  // ── In Progress — work order approved ──────────────────────────────────────
  inProgressWithApprovedWorkOrder: {
    ...BASE_REQUEST,
    status: "in_progress",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.approved,
    assignedTechnician: {
      userId: IDS.technicianId,
      name: "Mike Rivera",
      phone: "+1 (555) 234-5678",
      email: "mike@joesplumbing.com",
    },
    updatedAt: "2026-04-23T14:30:00Z",
  } as MaintenanceRequest,

  // ── In Progress — work order rejected (vendor needs to resubmit) ───────────
  inProgressWorkOrderRejected: {
    ...BASE_REQUEST,
    status: "in_progress",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.rejected,
    updatedAt: "2026-04-22T15:00:00Z",
  } as MaintenanceRequest,

  // ── In Progress — work order rejected then resubmitted (history) ───────────
  inProgressWithWorkOrderHistory: {
    ...BASE_REQUEST,
    status: "in_progress",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.pendingReview,
    workOrderHistory: [WORK_ORDERS.rejectedVague, WORK_ORDERS.rejected],
    updatedAt: "2026-04-23T10:00:00Z",
  } as MaintenanceRequest,

  // ── Awaiting Invoice — work done, vendor has 72hrs ─────────────────────────
  awaitingInvoice: {
    ...BASE_REQUEST,
    status: "awaiting_invoice",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.approved,
    completionNotes: [COMPLETION_NOTES[0]],
    actualCost: 289,
    invoiceDeadline: "2026-05-01T16:30:00Z",
    updatedAt: "2026-04-28T16:30:00Z",
  } as MaintenanceRequest,

  // ── Awaiting Invoice — with pending invoice submitted ──────────────────────
  awaitingInvoiceWithPendingInvoice: {
    ...BASE_REQUEST,
    status: "awaiting_invoice",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.approved,
    invoice: INVOICES.pending,
    completionNotes: [COMPLETION_NOTES[0]],
    actualCost: 289,
    invoiceDeadline: "2026-05-01T16:30:00Z",
    updatedAt: "2026-04-29T09:00:00Z",
  } as MaintenanceRequest,

  // ── Awaiting Invoice — invoice rejected, vendor needs to resubmit ──────────
  awaitingInvoiceWithRejectedInvoice: {
    ...BASE_REQUEST,
    status: "awaiting_invoice",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.approved,
    invoice: INVOICES.rejected,
    completionNotes: [COMPLETION_NOTES[0]],
    actualCost: 289,
    updatedAt: "2026-04-29T08:00:00Z",
  } as MaintenanceRequest,

  // ── Awaiting Invoice — QuickBooks invoice ──────────────────────────────────
  awaitingInvoiceFromQuickBooks: {
    ...BASE_REQUEST,
    status: "awaiting_invoice",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.approved,
    invoice: INVOICES.pendingFromQuickBooks,
    completionNotes: [COMPLETION_NOTES[0]],
    actualCost: 289,
    updatedAt: "2026-04-29T10:00:00Z",
  } as MaintenanceRequest,

  // ── Awaiting Invoice — scanned invoice with attachment ─────────────────────
  awaitingInvoiceScanned: {
    ...BASE_REQUEST,
    status: "awaiting_invoice",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.approved,
    invoice: INVOICES.pendingWithAttachment,
    completionNotes: [COMPLETION_NOTES[0]],
    actualCost: 289,
    updatedAt: "2026-04-29T09:00:00Z",
  } as MaintenanceRequest,

  // ── Completed — invoice approved, awaiting feedback ────────────────────────
  completedAwaitingFeedback: {
    ...BASE_REQUEST,
    status: "completed",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    completedAt: "2026-04-30T14:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.approved,
    invoice: INVOICES.approved,
    completionNotes: COMPLETION_NOTES,
    actualCost: 289,
    tenantFeedback: { status: "pending" },
    updatedAt: "2026-04-30T14:00:00Z",
  } as MaintenanceRequest,

  // ── Completed — tenant confirmed with 5-star rating ────────────────────────
  completedWithPositiveFeedback: {
    ...BASE_REQUEST,
    status: "completed",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    completedAt: "2026-04-30T14:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.approved,
    invoice: INVOICES.approvedAndPaid,
    completionNotes: COMPLETION_NOTES,
    actualCost: 289,
    tenantFeedback: {
      status: "confirmed",
      rating: 5,
      comment:
        "Mike was professional and cleaned up after himself. Fixed the leak perfectly. Would recommend!",
      submittedAt: "2026-05-01T10:00:00Z",
    },
    updatedAt: "2026-05-01T10:00:00Z",
  } as MaintenanceRequest,

  // ── Completed — tenant disputed ────────────────────────────────────────────
  completedWithDispute: {
    ...BASE_REQUEST,
    status: "completed",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    completedAt: "2026-04-30T14:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.approved,
    invoice: INVOICES.approved,
    completionNotes: COMPLETION_NOTES,
    actualCost: 289,
    tenantFeedback: {
      status: "disputed",
      rating: 1,
      comment:
        "The sink is still dripping after the repair. The leak comes back when I run hot water for more than 5 minutes.",
      submittedAt: "2026-05-01T18:00:00Z",
    },
    updatedAt: "2026-05-01T18:00:00Z",
  } as MaintenanceRequest,

  // ── Completed — billable, vendor paid ──────────────────────────────────────
  completedBillableAndPaid: {
    ...BASE_REQUEST,
    status: "completed",
    vendorId: IDS.vendorId,
    assignedBy: IDS.pmId,
    assignedAt: "2026-04-21T10:00:00Z",
    completedAt: "2026-04-30T14:00:00Z",
    vendorName: "Joe's Plumbing & Heating",
    workOrder: WORK_ORDERS.approved,
    invoice: INVOICES.approvedAndPaid,
    completionNotes: COMPLETION_NOTES,
    actualCost: 289,
    isBillable: true,
    tenantFeedback: {
      status: "confirmed",
      rating: 4,
      comment: "Good work overall.",
      submittedAt: "2026-05-01T10:00:00Z",
    },
    updatedAt: "2026-05-02T14:00:00Z",
  } as MaintenanceRequest,

  // ── Cancelled by PM ────────────────────────────────────────────────────────
  cancelledByPM: {
    ...BASE_REQUEST,
    status: "cancelled",
    vendorId: IDS.vendorId,
    vendorName: "Joe's Plumbing & Heating",
    updatedAt: "2026-04-22T09:00:00Z",
  } as MaintenanceRequest,

  // ── Cancelled by tenant (from open status) ─────────────────────────────────
  cancelledByTenant: {
    ...BASE_REQUEST,
    status: "cancelled",
    updatedAt: "2026-04-20T15:00:00Z",
  } as MaintenanceRequest,

  // ── Edge: No vendor assigned, no media, minimal fields ─────────────────────
  minimal: {
    _id: "doc-minimal-001",
    id: "doc-minimal-001",
    mruid: "MR-GEN-2026-099",
    cuid: IDS.cuid,
    title: "Squeaky door hinge",
    description: { text: "Front door hinge squeaks when opening." },
    category: "general",
    priority: "low",
    status: "open",
    permissionToEnter: false,
    isBillable: false,
    propertyId: IDS.propertyId,
    media: [],
    createdAt: "2026-04-19T08:00:00Z",
    updatedAt: "2026-04-19T08:00:00Z",
    tenantName: "Sarah Johnson",
    propertyAddress: "789 Oak Ave, Springfield, IL 62704",
  } as MaintenanceRequest,

  // ── Edge: Urgent, HVAC, all availability windows ───────────────────────────
  urgentHVAC: {
    _id: "doc-hvac-001",
    id: "doc-hvac-001",
    mruid: "MR-HVC-2026-005",
    cuid: IDS.cuid,
    title: "AC unit not cooling — 95°F inside",
    description: {
      text: "Central AC stopped cooling this morning. Thermostat shows 95°F inside, set to 72°F. Compressor outside unit is running but not blowing cold air. Two elderly residents in the unit.",
    },
    category: "hvac",
    priority: "urgent",
    status: "pending",
    permissionToEnter: true,
    hasPet: true,
    isBillable: false,
    propertyId: IDS.propertyId,
    tenantId: IDS.tenantId,
    availabilityInfo: {
      preferredDate: "2026-04-20",
      options: ["morning", "afternoon", "evening", "all_day"],
    },
    media: [
      {
        _id: "media-hvac-001",
        url: "https://cdn.example.com/sr/thermostat-95f.jpg",
        key: "maintenance/MR-HVC-2026-005/thermostat-95f.jpg",
        status: "active",
        uploadedBy: IDS.tenantId,
        uploadedAt: "2026-04-20T11:00:00Z",
        filename: "thermostat-95f.jpg",
      },
    ],
    createdAt: "2026-04-20T11:00:00Z",
    updatedAt: "2026-04-20T11:00:00Z",
    tenantName: "Robert & Helen Chen",
    propertyAddress: "456 Pine St, Unit 7A, Springfield, IL 62704",
    aiAnalysis: {
      suggestedCategory: "hvac",
      suggestedPriority: "urgent",
      confidence: 0.98,
      reasoning:
        "Complete AC failure in extreme heat with elderly occupants — immediate safety concern requiring urgent response.",
      processedAt: "2026-04-20T11:00:30Z",
      modelUsed: "claude-haiku-4-5",
    },
  } as MaintenanceRequest,
};

// ── Export all sub-fixtures for direct access ─────────────────────────────────

export {
  IDS as SR_IDS,
  COMPLETION_NOTES,
  WORK_ORDER_LINE_ITEMS,
  INVOICE_LINE_ITEMS,
};
