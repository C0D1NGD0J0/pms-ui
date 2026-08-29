import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Lease Details",
      description:
        "View the full lease agreement — terms, tenant info, payment history, and attached documents.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".tabs-container",
    popover: {
      title: "Lease Tabs",
      description:
        "Switch between Details, Property & Tenant, Financial terms, Payments, Documents, and Activity timeline.",
      side: "bottom",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Lease Actions",
      description:
        "Edit the lease, preview the document, send for signature, or manage renewals and terminations.",
      side: "bottom",
      align: "end",
    },
  },
];
