// ── Enums (string union types) ────────────────────────────────────────────────

export type MRStatus =
  | "pending"
  | "open"
  | "assigned"
  | "in_progress"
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

export type MRMediaStatus = "active" | "inactive";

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
  description?: string;
  documentName?: string;
}

export interface MRInvoiceLineItem {
  description: string;
  quantity: number;
  unitPriceInCents: number;
  amountInCents: number;
}

export interface MRInvoice {
  submittedBy: string; // User ID
  submittedAt: string; // ISO date string
  amountInCents: number;
  currency: string;
  description: string;
  status: MRInvoiceStatus;
  source: MRInvoiceSource;
  lineItems?: MRInvoiceLineItem[];
  attachmentUrl?: string;
  attachmentKey?: string;
  reviewedBy?: string; // User ID
  reviewedAt?: string; // ISO date string
  rejectionReason?: string;
  externalInvoiceId?: string;
  externalInvoiceUrl?: string;
}

export interface MRAIAnalysis {
  suggestedVendorId?: string;
  confidence?: number;
  reasoning?: string;
  processedAt?: string; // ISO date string
  modelUsed?: string;
}

// ── Core interface ────────────────────────────────────────────────────────────

export interface MaintenanceRequest {
  _id: string;
  id: string;
  mruid: string;
  cuid: string;
  title: string;
  description: MRDescription;
  category: MRCategory;
  priority: MRPriority;
  status: MRStatus;
  permissionToEnter: boolean;
  isBillable: boolean;
  propertyId: string;
  propertyUnitId?: string;
  tenantId?: string;
  vendorId?: string;
  managedBy?: string;
  assignedBy?: string;
  locationDescription?: string;
  availabilityInfo?: MRAvailabilityInfo;
  invoice?: MRInvoice;
  media: MRMedia[];
  completionNotes?: MRCompletionNote[];
  aiAnalysis?: MRAIAnalysis;
  estimatedCost?: number;
  actualCost?: number;
  scheduledDate?: string; // ISO date string
  assignedAt?: string; // ISO date string
  completedAt?: string; // ISO date string
  deletedAt?: string; // ISO date string
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
}

// ── List view (server populates property address + vendor name) ───────────────

export interface MaintenanceListItem {
  mruid: string;
  cuid?: string;
  title: string;
  category: MRCategory;
  priority: MRPriority;
  status: MRStatus;
  propertyAddress: string;  // populated from propertyId
  vendorName: string | null; // populated from vendorId
  createdAt: string;
}

// ── Stats ─────────────────────────────────────────────────────────────────────

export interface MaintenanceStats {
  total: number;
  open: number;
  inProgress: number;
  completed: number;
  cancelled: number;
  pending: number;
  pendingInvoices: number;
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

// ── API payload types ─────────────────────────────────────────────────────────

export interface CreateMaintenanceRequestPayload {
  title: string;
  description: MRDescription;
  category: MRCategory;
  priority?: MRPriority;
  propertyId: string;
  unitId?: string;
  permissionToEnter: boolean;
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
  estimatedCost?: number;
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
}

export interface RejectInvoicePayload {
  rejectionReason: string;
}

export interface UpdateStatusPayload {
  status: MRStatus;
}
