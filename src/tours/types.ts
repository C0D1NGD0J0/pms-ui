export enum TourId {
  PROFILE = "profile",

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

  // Tenant listing pages
  TENANT_PAYMENTS = "tenant-payments",
  TENANT_SERVICE_REQUESTS = "tenant-service-requests",
  TENANT_INSPECTIONS = "tenant-inspections",

  // Tenant detail pages
  TENANT_LEASE = "tenant-lease",
  TENANT_SR_DETAIL = "tenant-sr-detail",
  TENANT_INSPECTION = "tenant-inspection",
  TENANT_PAYMENT_DETAIL = "tenant-payment-detail",

  TENANT_GUEST_PASSES = "tenant-guest-passes",

  // Vendor portal pages
  VENDOR_SR_DETAIL = "vendor-sr-detail",
  VENDOR_DASHBOARD = "vendor-dashboard",
  VENDOR_PAYMENTS = "vendor-payments",
  VENDOR_SERVICE_REQUESTS = "vendor-service-requests",
  VENDOR_TEAM_MEMBERS = "vendor-team-members",
  VENDOR_JOBS = "vendor-jobs",

  // Visitor requests
  VISITOR_REQUESTS = "visitor-requests",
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
