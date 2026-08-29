import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Lease Management",
      description:
        "Leases connect tenants to your properties. Create, renew, and track all agreements from here.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Create Your First Lease",
      description:
        "Click here to draft a new lease — select a property, assign a tenant, set rent and deposit amounts.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: '[data-tour-id="nav-payments"]',
    popover: {
      title: "Track Payments",
      description:
        "Once a lease is active, rent payments are tracked automatically. Visit Payments to record transactions and view history.",
      side: "right",
    },
  },
  {
    element: '[data-tour-id="nav-service-requests"]',
    popover: {
      title: "Maintenance Requests",
      description:
        "Tenants can submit service requests once they have an active lease. You can also create requests on their behalf.",
      side: "right",
    },
  },
];
