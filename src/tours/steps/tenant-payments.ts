import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Your Payments",
      description:
        "View your rent history, upcoming payments, and make payments directly from here.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Payment History",
      description:
        "See all your past and upcoming payments. Click any row to view the full invoice and pay online.",
      side: "top",
    },
  },
];
