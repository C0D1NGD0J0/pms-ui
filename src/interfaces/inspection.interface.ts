// ─── Enums ────────────────────────────────────────────────────────────────────

export enum InspectionType {
  MOVE_IN = "move_in",
  MOVE_OUT = "move_out",
  ROUTINE = "routine",
}

export enum InspectionStatus {
  SCHEDULED = "scheduled",
  IN_PROGRESS = "in_progress",
  SUBMITTED = "submitted",
  PENDING_REVIEW = "pending_review",
  APPROVED = "approved",
  DISPUTED = "disputed",
  CANCELLED = "cancelled",
}

export enum ConditionRating {
  EXCELLENT = "excellent",
  GOOD = "good",
  FAIR = "fair",
  POOR = "poor",
  NA = "na",
}

export enum InspectionMediaStatus {
  PENDING = "pending",
  PROCESSING = "processing",
  ACTIVE = "active",
  INACTIVE = "inactive",
  DELETED = "deleted",
}

// ─── Rich text subdocument (matches MR / property pattern) ─────────────────

export interface IRichText {
  text: string;
  html?: string;
}

// ─── Subdocument interfaces ─────────────────────────────────────────────────

export interface IInspectionItem {
  name: string;
  condition: ConditionRating;
  notes?: string;
}

export interface IInspectionMedia {
  url: string;
  key?: string;
  status: InspectionMediaStatus;
  uploadedAt: string;
  uploadedBy?: string;
  description?: string;
  filename?: string;
  /** UI only — upload state of a picked file while the draft saves (never sent). */
  uploadStatus?: "uploading" | "failed";
}

export interface IInspectionRoom {
  name: string;
  condition: ConditionRating;
  notes?: IRichText;
  items: IInspectionItem[];
  media: IInspectionMedia[];
}

export interface IInspectionAIRiskFlag {
  type:
    | "damage_detected"
    | "dispute_risk"
    | "missing_documentation"
    | "photo_mismatch"
    | "rating_inconsistency";
  severity: "low" | "medium" | "high";
  description: string;
  roomName: string;
}

export interface IInspectionAIAnalysis {
  riskFlags: IInspectionAIRiskFlag[];
  overallSummary: string;
  analyzedAt: string;
}

export interface IInspectionNote {
  authorId: string;
  timestamp: string;
  author: string;
  html?: string;
  note: string;
}

export interface IInspectionReportDocument {
  status: "pending" | "active" | "inactive" | "failed";
  generatedAt: string;
  filename: string;
  error?: string;
  size?: number;
  url: string;
  key: string;
}

// ─── Main document interface ────────────────────────────────────────────────

export interface IInspection {
  _id: string;
  iuid: string;
  cuid: string;
  type: InspectionType;
  status: InspectionStatus;
  leaseId:
    | string
    | {
        _id: string;
        // Populated virtual from the API (inspectionDAO LEASE_POPULATE)
        propertyUnitInfo?: { _id: string; unitNumber: string };
      };
  propertyId:
    | string
    | {
        _id: string;
        pid: string;
        name: string;
        address: Record<string, string>;
      };
  inspectorUid: string;
  inspectorInfo?: { firstName: string; lastName: string; email: string } | null;
  tenantId:
    | string
    | {
        _id: string;
        uid: string;
        email: string;
        profile?: {
          personalInfo?: { firstName: string; lastName: string };
        };
      };
  scheduledDate: string;
  completedDate?: string;
  submittedAt?: string;
  approvedAt?: string;
  tenantAcknowledgedAt?: string;
  disputeNotes?: IRichText;
  overallCondition?: ConditionRating;
  overallNotes?: IRichText;
  aiAnalysis?: IInspectionAIAnalysis;
  reportDocument?: IInspectionReportDocument;
  refundInfo?: {
    amount: number;
    proposedRefund?: number;
    currency: string;
    isRefunded: boolean; // flips only once the Stripe deposit refund has succeeded
  };
  notes?: IInspectionNote[];
  rooms: IInspectionRoom[];
  media: IInspectionMedia[];
  createdBy: string;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IInspectionListItem {
  iuid: string;
  type: InspectionType;
  status: InspectionStatus;
  scheduledDate: string;
  propertyName: string | null;
  unitNumber: string | null;
  tenantName: string | null;
  inspectorName: string | null;
}

// ─── Service input types ────────────────────────────────────────────────────

export interface ICreateInspection {
  type: InspectionType;
  leaseId?: string;
  propertyId?: string;
  propertyUnitId?: string;
  inspectorId?: string;
  scheduledDate: string;
  overallNotes?: IRichText;
  refundDeposit?: boolean;
  rooms?: Partial<IInspectionRoom>[];
}

export interface IUpdateInspection {
  overallCondition?: ConditionRating;
  overallNotes?: IRichText;
  rooms?: IInspectionRoom[];
  mediaToRemove?: { roomIndex: number; mediaIndex: number }[];
}

export interface IDisputeInspection {
  disputeNotes: IRichText;
}

export interface IListInspectionsQuery {
  propertyId?: string;
  type?: InspectionType;
  status?: InspectionStatus;
  page?: number;
  limit?: number;
}
