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
  uploadedBy: string;
  description?: string;
  filename?: string;
}

export interface IInspectionRoom {
  name: string;
  condition: ConditionRating;
  notes?: IRichText;
  items: IInspectionItem[];
  media: IInspectionMedia[];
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
        propertyUnitId?: { _id: string; unitNumber: string };
      };
  propertyId:
    | string
    | {
        _id: string;
        pid: string;
        title: string;
        address: Record<string, string>;
      };
  inspectorId:
    | string
    | { _id: string; firstName: string; lastName: string; email: string };
  tenantId:
    | string
    | { _id: string; firstName: string; lastName: string; email: string };
  scheduledDate: string;
  completedDate?: string;
  submittedAt?: string;
  approvedAt?: string;
  tenantAcknowledgedAt?: string;
  disputeNotes?: IRichText;
  overallCondition?: ConditionRating;
  overallNotes?: IRichText;
  reportDocument?: IInspectionReportDocument;
  refundInfo?: {
    amount: number;
    isRefunded: boolean;
  };
  rooms: IInspectionRoom[];
  media: IInspectionMedia[];
  createdBy: string;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Service input types ────────────────────────────────────────────────────

export interface ICreateInspection {
  type: InspectionType;
  leaseId: string;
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
