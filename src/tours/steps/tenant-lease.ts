import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Your Leases",
      description:
        "View all your lease agreements — active and past. Click any lease to see the full details.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".card-grid",
    popover: {
      title: "Lease Summary",
      description:
        "Quick stats showing your active leases, monthly rent, and when your current lease ends.",
      side: "bottom",
    },
  },
  {
    element: '[data-tour-id="nav-payments"]',
    popover: {
      title: "Make Payments",
      description:
        "Head to Payments to view your balance and make rent payments.",
      side: "right",
    },
  },
];
