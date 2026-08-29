import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Tenant Management",
      description:
        "View all tenants across your properties. Track lease status, occupancy, and rental income.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".card-grid-container",
    popover: {
      title: "Tenant Metrics",
      description:
        "Key stats at a glance — total tenants, active leases, occupancy rate, and average monthly rent.",
      side: "bottom",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Tenant Directory",
      description:
        "Browse all tenants, filter by status, and click any row to view their lease, payments, and history.",
      side: "top",
    },
  },
];
