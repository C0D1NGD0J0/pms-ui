import { calcLeaseDurationMonths, generateLegendColors } from "./calculations";

export { generateLegendColors };

export interface LeaseStatusStats {
  name: string;
  value: number;
  percentage: number;
}

export interface LeaseDurationStats {
  name: string;
  value: number;
}

/**
 * Format lease date to display format
 */
export const formatLeaseDate = (date?: Date | string): string => {
  if (!date) return "N/A";
  return new Date(date).toLocaleDateString();
};

/**
 * Calculate lease duration in months
 */
/** @alias calcLeaseDurationMonths */
export const calculateLeaseDuration = calcLeaseDurationMonths;

/**
 * Format monthly rent to currency
 * @param amount - Amount in cents
 */
export const formatRent = (amount?: number): string => {
  if (!amount) return "N/A";
  // Convert cents to dollars and format
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount / 100);
};

/**
 * Get status badge class based on lease status
 */
export const getLeaseStatusBadgeClass = (
  status: string
): "success" | "warning" | "danger" => {
  switch (status) {
    case "active":
      return "success";
    case "pending_renewal":
      return "warning";
    case "inactive":
    default:
      return "danger";
  }
};

/**
 * Get status text for display
 */
export const getLeaseStatusText = (status: string): string => {
  switch (status) {
    case "active":
      return "Active";
    case "pending_renewal":
      return "Pending Renewal";
    case "inactive":
      return "Inactive";
    default:
      return "Unknown";
  }
};

/**
 * Get rent status badge class
 */
export const getRentStatusBadgeClass = (
  status: string
): "success" | "warning" | "danger" | "n/a" => {
  switch (status) {
    case "current":
      return "success";
    case "pending":
      return "warning";
    case "overdue":
    case "n/a":
      return "danger";
    default:
      return "danger";
  }
};

/**
 * Get rent status text for display
 */
export const getRentStatusText = (status: string): string => {
  switch (status) {
    case "current":
      return "Current";
    case "pending":
      return "Pending";
    case "overdue":
      return "Overdue";
    case "n/a":
      return "unavailable";
    default:
      return "Unknown";
  }
};

