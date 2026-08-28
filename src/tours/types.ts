export enum TourId {
  // List pages
  PM_DASHBOARD = "pm-dashboard",
  STAFF_DASHBOARD = "staff-dashboard",
  PROPERTIES = "properties",
  LEASE_PAYMENTS = "lease-payments",
  SERVICE_REQUESTS = "service-requests",
  INSPECTIONS = "inspections",
  TENANT_WELCOME = "tenant-welcome",
  USER_MANAGEMENT = "user-management",
  ACCOUNT_SETTINGS = "account-settings",
  PAYMENTS = "payments",
  STAFF_LIST = "staff-list",
  TENANTS_LIST = "tenants-list",
  VENDORS_LIST = "vendors-list",

  // PM detail pages
  PROPERTY_DETAIL = "property-detail",
  LEASE_DETAIL = "lease-detail",
  SR_DETAIL = "sr-detail",
  INSPECTION_DETAIL = "inspection-detail",

  STAFF_DETAIL = "staff-detail",
  TENANT_DETAIL = "tenant-detail",
  VENDOR_DETAIL = "vendor-detail",

  // Tenant detail pages
  TENANT_LEASE = "tenant-lease",
  TENANT_SR_DETAIL = "tenant-sr-detail",
  TENANT_INSPECTION = "tenant-inspection",
  TENANT_PAYMENT_DETAIL = "tenant-payment-detail",

  // Vendor detail pages
  VENDOR_SR_DETAIL = "vendor-sr-detail",
}

export type TourRole = "pm" | "staff" | "tenant" | "vendor";

export interface TourStep {
  /** CSS selector for the target element */
  element: string;
  popover: {
    title: string;
    description: string;
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
  };
  /** Runs before highlight — e.g., expand collapsed sidebar */
  onHighlightStarted?: () => void;
}

export interface TourConfig {
  id: TourId;
  roles: TourRole[];
  version: number;
  loader: () => Promise<{ steps: TourStep[] }>;
}
