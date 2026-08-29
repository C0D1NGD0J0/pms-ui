import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Your Assignments",
      description:
        "View all service requests assigned to you. Filter by status to find active, pending, or completed jobs.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Job List",
      description:
        "Browse your assignments, check priorities, and click any row to view details, submit work orders, or send invoices.",
      side: "top",
    },
  },
];
