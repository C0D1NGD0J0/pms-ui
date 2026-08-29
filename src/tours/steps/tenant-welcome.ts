import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".tm-dashboard__hero",
    popover: {
      title: "Welcome to Your Tenant Portal",
      description:
        "This is your home base — manage your lease, payments, and maintenance requests all in one place.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: '[data-tour-id="nav-lease"]',
    popover: {
      title: "View Your Lease",
      description:
        "Check your lease details, terms, and attached documents anytime.",
      side: "right",
    },
  },
  {
    element: '[data-tour-id="nav-payments"]',
    popover: {
      title: "Payments",
      description:
        "See your balance, view payment history, and make rent payments directly from here.",
      side: "right",
    },
  },
  {
    element: '[data-tour-id="nav-service-requests"]',
    popover: {
      title: "Service Requests",
      description:
        "Report maintenance issues anytime. Track the status of your requests and communicate with your property manager.",
      side: "right",
    },
  },
  {
    element: '[data-tour-id="nav-inspections"]',
    popover: {
      title: "Inspections",
      description:
        "Complete move-in and move-out inspections from here. Document the condition of your unit with photos and notes.",
      side: "right",
    },
  },
];
