export type ReportPeriod = "last_30_days" | "last_90_days" | "custom";

export type ReportStatus = "pending" | "processing" | "completed" | "failed";

export type ScheduleFrequency = "monthly" | "quarterly";

export const REPORT_SECTIONS = [
  "executive_summary",
  "financial_overview",
  "payment_analysis",
  "lease_occupancy",
  "maintenance",
  "expenses",
  "tenants",
  "vendors",
  "inspections",
] as const;

export type ReportSection = (typeof REPORT_SECTIONS)[number];

/** Sections users can toggle — executive_summary is always included automatically */
export const SELECTABLE_SECTIONS = REPORT_SECTIONS.filter(
  (s) => s !== "executive_summary"
);

export const MAX_REPORT_EMAIL_RECIPIENTS = 10;

// ── API Response Types ──────────────────────────────────────────────────────

export interface IReportMeta {
  maxReportsPerMonth: number;
  maxReportSections: number;
  maxReportEmails: number;
  usedThisMonth: number;
  cooldownActive: boolean;
  cooldownRemaining: number;
}

export interface IReportListItem {
  _id: string;
  reportId?: string;
  status: ReportStatus;
  period: ReportPeriod;
  startDate: string;
  endDate: string;
  sections: ReportSection[];
  emailRecipients?: string[];
  propertyId: string;
  failedReason?: string;
  aiSummary?: string;
  createdAt: string;
  completedAt?: string;
}

export interface IReportStatusResponse extends IReportListItem {
  presignedUrl?: string;
  expiresAt?: string;
  filename?: string;
}

export interface IReportSchedule {
  _id: string;
  cuid: string;
  frequency: ScheduleFrequency;
  sections: ReportSection[];
  emailRecipients: string[];
  propertyId: string;
  nextRunAt: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ── Request Payloads ────────────────────────────────────────────────────────

export interface GenerateReportPayload {
  period: ReportPeriod;
  startDate?: string;
  endDate?: string;
  propertyId: string;
  sections?: ReportSection[];
  emailRecipients?: string[];
}

export interface UpsertSchedulePayload {
  frequency: ScheduleFrequency;
  sections?: ReportSection[];
  emailRecipients?: string[];
  propertyId: string;
  isActive?: boolean;
}

// ── API Response Wrappers ───────────────────────────────────────────────────

export interface ReportListResponse {
  success: boolean;
  data: {
    reports: IReportListItem[];
    pagination: {
      total: number;
      perPage: number;
      totalPages: number;
      currentPage: number;
      hasMoreResource: boolean;
    };
    meta?: IReportMeta;
  };
  message?: string;
}

export interface ReportGenerateResponse {
  success: boolean;
  data: {
    reportId: string;
    status: ReportStatus;
  };
  message?: string;
}

export interface ReportStatusApiResponse {
  success: boolean;
  data: IReportStatusResponse;
  message?: string;
}

export interface ReportScheduleResponse {
  success: boolean;
  data: IReportSchedule | null;
  message?: string;
}

export interface ScheduleUpsertResponse {
  success: boolean;
  data: {
    scheduleId: string;
  };
  message?: string;
}

export interface DeleteScheduleResponse {
  success: boolean;
  data: {
    deactivated: boolean;
  };
  message?: string;
}

export interface DeleteReportResponse {
  success: boolean;
  data: {
    deleted: boolean;
  };
  message?: string;
}
