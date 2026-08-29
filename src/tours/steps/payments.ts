import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Payment Management",
      description:
        "Track rent collections, request payments, record manual entries, and view financial reports.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".settings-sidebar",
    popover: {
      title: "Payment Sections",
      description:
        "Navigate between Rent Payments, Request Payment, Record Payment, Expenses, Payouts, and Financial Reports.",
      side: "right",
    },
  },
  {
    element: ".settings-main",
    popover: {
      title: "Payment Details",
      description:
        "View and manage payment data for the selected section. Filter by date, status, or property to find what you need.",
      side: "left",
    },
  },
];
