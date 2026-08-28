import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".employee-header",
    popover: {
      title: "Tenant Profile",
      description:
        "View this tenant's status, lease info, and key stats like payment history and open requests.",
      side: "bottom",
    },
  },
  {
    element: ".employee-tabs",
    popover: {
      title: "Tenant Details",
      description:
        "Switch between Overview, Lease Details, Payment History, Maintenance requests, Contact info, and Documents.",
      side: "top",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Tenant Actions",
      description:
        "Deactivate the tenant, resend their invite, or navigate back to the tenant list.",
      side: "bottom",
      align: "end",
    },
  },
];
