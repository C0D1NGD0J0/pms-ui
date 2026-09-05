import type { ReportStatus } from "@interfaces/report.interface";

export const PERIOD_OPTIONS = [
  { label: "Last 30 Days", value: "last_30_days" },
  { label: "Last 90 Days", value: "last_90_days" },
  { label: "Custom Range", value: "custom" },
];

export const PERIOD_LABELS: Record<string, string> = {
  last_30_days: "Last 30 Days",
  last_90_days: "Last 90 Days",
  custom: "Custom Range",
};

export const STATUS_MAP: Record<
  ReportStatus,
  "active" | "pending" | "completed" | "in-progress" | "error" | "warning"
> = {
  pending: "pending",
  processing: "in-progress",
  completed: "completed",
  failed: "error",
};

export const SECTION_ICONS: Record<string, string> = {
  financial_overview: "bx-bar-chart-alt-2",
  payment_analysis: "bx-credit-card",
  lease_occupancy: "bx-home",
  maintenance: "bx-wrench",
  expenses: "bx-wallet",
  tenants: "bx-user-circle",
  vendors: "bx-store",
  inspections: "bx-clipboard",
};

export const SECTION_COLORS: Record<string, string> = {
  financial_overview: "success",
  payment_analysis: "info",
  lease_occupancy: "warning",
  maintenance: "danger",
  expenses: "secondary",
  tenants: "primary",
  vendors: "success",
  inspections: "info",
};
