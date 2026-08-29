import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Earnings & Payments",
      description:
        "Track your revenue, view payment history, and monitor your payout status.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".card-grid-container",
    popover: {
      title: "Earnings Overview",
      description:
        "See your total earnings, pending payments, and completed payouts at a glance.",
      side: "bottom",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Payment History",
      description:
        "View all your invoices and payments. Click any row to see the full details.",
      side: "top",
    },
  },
];
