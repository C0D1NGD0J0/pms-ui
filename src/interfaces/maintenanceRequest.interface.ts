// ── Const tuple arrays (for Zod .enum()) ─────────────────────────────────────

export const MR_CATEGORIES = [
  "plumbing",
  "electrical",
  "hvac",
  "appliance",
  "structural",
  "cosmetic",
  "pest_control",
  "landscaping",
  "general",
  "other",
] as const;

export const MR_PRIORITIES = ["urgent", "high", "medium", "low"] as const;

export const MR_AVAILABILITY_WINDOWS = [
  "morning",
  "afternoon",
  "evening",
  "all_day",
  "weekdays_only",
  "weekends_only",
] as const;

// ── Enums (string union types) ────────────────────────────────────────────────

export type MRStatus =
  | "pending"
  | "open"
  | "assigned"
  | "in_progress"
  | "awaiting_invoice"
  | "completed"
  | "cancelled";

export type MRPriority = "urgent" | "high" | "medium" | "low";

export type MRCategory =
  | "plumbing"
  | "electrical"
  | "hvac"
  | "appliance"
  | "structural"
  | "cosmetic"
  | "pest_control"
  | "landscaping"
  | "general"
  | "other";

export type MRInvoiceStatus = "pending" | "approved" | "rejected";

export type MRInvoiceSource = "manual" | "quickbooks" | "freshbooks" | "jobber";

export type MRMediaStatus =
  | "pending"
  | "processing"
  | "active"
  | "inactive"
  | "deleted";

export type MRAvailabilityWindow =
  | "morning"
  | "afternoon"
  | "evening"
  | "all_day"
  | "weekdays_only"
  | "weekends_only";

// ── Sub-shapes ────────────────────────────────────────────────────────────────

export interface MRDescription {
  text: string;
  html?: string;
}

export interface MRAvailabilityInfo {
  preferredDate?: string; // ISO date string
  options: MRAvailabilityWindow[];
}

export interface MRCompletionNote {
  _id?: string;
  author: string; // User ID
  note: string;
  createdAt: string; // ISO date string
}

export interface MRMedia {
  _id?: string;
  url: string;
  key?: string;
  externalUrl?: string;
  status: MRMediaStatus;
  uploadedBy: string; // User ID
  uploadedAt: string; // ISO date string
  description?: string; // max 150 chars
  filename?: string; // max 100 chars
}

export interface MRInvoiceLineItem {
  description: string;
  quantity: number;
  unitPriceInCents: number;
  amountInCents: number;
}

export type MRVendorPayoutStatus = "pending" | "processing" | "paid";

export interface MRInvoice {
  submittedAt: string; // ISO date string
  amountInCents: number;
  currency: string;
  description: string;
  status: MRInvoiceStatus;
  source: MRInvoiceSource;
  lineItems?: MRInvoiceLineItem[];
  attachmentUrl?: string;
  attachmentKey?: string;
  reviewedAt?: string; // ISO date string
  rejectionReason?: string;
  externalInvoiceId?: string;
  externalInvoiceUrl?: string;
  vendorPayoutStatus?: MRVendorPayoutStatus;
  vendorPaidAt?: string; // ISO date string
  tenantPaymentStatus?: "paid" | "unpaid" | "refunded";
  stripeReceiptUrl?: string;
}

export interface MRAIAnalysis {
  suggestedCategory?: MRCategory;
  suggestedPriority?: MRPriority;
  suggestedVendorId?: string;
  suggestedVendorName?: string;
  confidence?: number;
  reasoning?: string;
  processedAt?: string; // ISO date string
  modelUsed?: string;
  accepted?: boolean;
}

// ── Core interface ────────────────────────────────────────────────────────────

export interface MaintenanceRequest {
  _id: string;
  /** The property's currency; work orders, budgets and costs are in it */
  currency?: string | null;
  id: string;
  mruid: string;
  cuid: string;
  title: string;
  description: MRDescription;
  category: MRCategory;
  priority: MRPriority;
  status: MRStatus;
  permissionToEnter: boolean;
  hasPet?: boolean;
  isBillable: boolean;
  propertyId: string;
  propertyUnit?: { unitNumber?: string | null; puid?: string | null } | null;
  tenantId?: string;
  vendorId?: string;
  managedBy?: string;
  locationDescription?: string;
  availabilityInfo?: MRAvailabilityInfo;
  invoice?: MRInvoice;
  media: MRMedia[];
  completionNotes?: MRCompletionNote[];
  aiAnalysis?: MRAIAnalysis;
  estimatedCost?: number; // cents — display with formatCurrency
  actualCost?: number;
  scheduledDate?: string; // ISO date string
  leaseEndDate?: string; // YYYY-MM-DD — end date of the active lease on this property/unit
  assignedAt?: string; // ISO date string
  completedAt?: string; // ISO date string
  invoiceDeadline?: string; // ISO date string — 72hr window for invoice submission
  tenantFeedback?: {
    status: "pending" | "confirmed" | "disputed";
    rating?: number;
    comment?: string;
    submittedAt?: string;
  };
  deletedAt?: string; // ISO date string
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
  assignedTechnician?: MRTechnician;
  workOrder?: MRWorkOrder;
  workOrderHistory?: MRWorkOrder[];
  // Server-populated display fields (present on detail response):
  tenantName?: string;
  vendorName?: string | null;
  vendorVuid?: string | null; // assigned vendor's public id — preselects the assign modal
  propertyAddress?: string;
}

// ── List view (server populates property address + vendor name) ───────────────

export interface MaintenanceListItem {
  mruid: string;
  cuid?: string;
  title: string;
  category: MRCategory;
  priority: MRPriority;
  status: MRStatus;
  invoice?: {
    invuid?: string | null;
    status?: MRInvoiceStatus | "paid" | null;
    amountInCents?: number | null;
    vendorPayoutStatus?: MRVendorPayoutStatus | null;
    submittedAt?: string | null;
  } | null;
  propertyAddress: string; // populated from propertyId
  vendorName: string | null; // populated from vendorId
  assignedTechnician?: MRTechnician;
  aiAnalysis?: Pick<MRAIAnalysis, "accepted" | "confidence" | "processedAt">;
  createdAt: string;
}

// ── Stats ─────────────────────────────────────────────────────────────────────

export interface MaintenanceStats {
  total: number;
  open: number;
  assigned: number;
  inProgress: number;
  awaitingInvoice: number;
  completed: number;
  cancelled: number;
  pending: number;
  pendingInvoices: number;
  avgResolutionDays: number;
  byCategory: Partial<Record<MRCategory, number>>;
  byPriority: Partial<Record<MRPriority, number>>;
}

export interface MaintenanceFilters {
  status?: MRStatus | MRStatus[];
  priority?: MRPriority;
  category?: MRCategory;
  isBillable?: boolean;
  propertyId?: string;
  vendorId?: string;
  tenantId?: string;
  unitId?: string;
  dateFrom?: string;
  dateTo?: string;
}

// ── Work Order ────────────────────────────────────────────────────────────────

export type MRWorkOrderStatus = "pending_review" | "approved" | "rejected";

export interface MRTechnician {
  uid?: string; // absent on requests accepted before technician uids were stored
  name: string;
  phone?: string;
  email?: string;
}

export interface MRWorkOrderLineItem {
  description: string;
  quantity: number;
  unitPriceInCents: number;
  amountInCents: number;
}

export interface MRWorkOrder {
  status: MRWorkOrderStatus;
  submittedBy: string;
  reviewedBy?: string;
  scope: string | { text: string; html?: string };
  estimatedCostInCents: number;
  lineItems?: MRWorkOrderLineItem[];
  rejectionReason?: string;
  notes?: string;
  scheduledDate?: string; // ISO datetime string — vendor-confirmed visit time
  submittedAt: string;
  reviewedAt?: string;
}

// ── API payload types ─────────────────────────────────────────────────────────

export interface CreateMaintenanceRequestPayload {
  title: string;
  description: MRDescription;
  category: MRCategory;
  priority?: MRPriority;
  propertyId: string;
  unitId?: string;
  permissionToEnter: boolean;
  hasPet?: boolean;
  locationDescription?: string;
  preferredDate?: string; // ISO date — advisory, must be in the future
  availabilityInfo?: {
    preferredDate?: string;
    options: MRAvailabilityWindow[];
  };
}

export interface AssignVendorPayload {
  vendorId: string;
  scheduledDate?: string; // ISO date string
  estimatedCost?: number; // dollars — the API converts to cents on assign
}

export interface CompleteMaintenancePayload {
  completionNotes?: string;
  actualCost?: number;
}

export interface CancelMaintenancePayload {
  reason?: string;
}

export interface DeclineAssignmentPayload {
  reason?: string;
}

export interface SubmitInvoicePayload {
  description: string;
  amount: number;
  currency?: string;
  source?: MRInvoiceSource;
  lineItems?: MRInvoiceLineItem[];
  externalInvoiceId?: string;
  externalInvoiceUrl?: string;
  attachment?: { url: string; key: string; filename: string };
}

export interface RejectInvoicePayload {
  rejectionReason: string;
}

export interface UpdateStatusPayload {
  status: MRStatus;
}

export interface AcceptAssignmentPayload {
  action: "accept";
  technician?: {
    name: string;
    phone?: string;
    email?: string;
    uid?: string; // user UID of the team member doing the work
  };
}

export interface SubmitWorkOrderPayload {
  scope: string;
  estimatedCostInCents: number;
  lineItems?: MRWorkOrderLineItem[];
  notes?: string;
  scheduledDate?: string; // ISO datetime string — vendor-confirmed visit time
  invoiceSource?: MRInvoiceSource;
  externalInvoiceId?: string;
  externalInvoiceUrl?: string;
}

export interface ReviewWorkOrderPayload {
  action: "approve" | "reject";
  rejectionReason?: string;
}

export interface InvoiceExtractionResult {
  description: string;
  amountInCents: number;
  currency?: string;
  confidence: number;
  lineItems?: MRInvoiceLineItem[];
  vendorName?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
}
