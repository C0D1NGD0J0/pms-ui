import { TourConfig, TourId } from "./types";

export const TOUR_REGISTRY: TourConfig[] = [
  {
    id: TourId.PM_DASHBOARD,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/pm-dashboard"),
  },
  {
    id: TourId.STAFF_DASHBOARD,
    roles: ["staff"],
    version: 1,
    loader: () => import("./steps/staff-dashboard"),
  },
  {
    id: TourId.PROPERTIES,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/first-property"),
  },
  {
    id: TourId.LEASE_PAYMENTS,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/lease-payments"),
  },
  {
    id: TourId.SERVICE_REQUESTS,
    roles: ["pm"],
    version: 2,
    loader: () => import("./steps/service-requests"),
  },
  {
    id: TourId.INSPECTIONS,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/inspections"),
  },
  {
    id: TourId.TENANT_WELCOME,
    roles: ["tenant"],
    version: 1,
    loader: () => import("./steps/tenant-welcome"),
  },
  {
    id: TourId.USER_MANAGEMENT,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/user-management"),
  },
  {
    id: TourId.ACCOUNT_SETTINGS,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/account-settings"),
  },
  {
    id: TourId.PAYMENTS,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/payments"),
  },
  {
    id: TourId.STAFF_LIST,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/staff-list"),
  },
  {
    id: TourId.TENANTS_LIST,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/tenants-list"),
  },
  {
    id: TourId.VENDORS_LIST,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/vendors-list"),
  },

  // PM detail pages
  {
    id: TourId.PROPERTY_DETAIL,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/property-detail"),
  },
  {
    id: TourId.LEASE_DETAIL,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/lease-detail"),
  },
  {
    id: TourId.SR_DETAIL,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/sr-detail"),
  },
  {
    id: TourId.STAFF_DETAIL,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/staff-detail"),
  },
  {
    id: TourId.TENANT_DETAIL,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/tenant-detail"),
  },
  {
    id: TourId.VENDOR_DETAIL,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/vendor-detail"),
  },
  {
    id: TourId.INSPECTION_DETAIL,
    roles: ["pm"],
    version: 1,
    loader: () => import("./steps/inspection-detail"),
  },

  // Tenant detail pages
  {
    id: TourId.TENANT_LEASE,
    roles: ["tenant"],
    version: 1,
    loader: () => import("./steps/tenant-lease"),
  },
  {
    id: TourId.TENANT_SR_DETAIL,
    roles: ["tenant"],
    version: 1,
    loader: () => import("./steps/tenant-sr-detail"),
  },
  {
    id: TourId.TENANT_INSPECTION,
    roles: ["tenant"],
    version: 1,
    loader: () => import("./steps/tenant-inspection"),
  },
  {
    id: TourId.TENANT_PAYMENT_DETAIL,
    roles: ["tenant"],
    version: 1,
    loader: () => import("./steps/tenant-payment-detail"),
  },

  // Vendor detail pages
  {
    id: TourId.VENDOR_SR_DETAIL,
    roles: ["vendor"],
    version: 1,
    loader: () => import("./steps/vendor-sr-detail"),
  },
];

export const getTourConfig = (id: TourId): TourConfig | undefined =>
  TOUR_REGISTRY.find((t) => t.id === id);
