import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".tm-dashboard__stats",
    popover: {
      title: "Your Dashboard",
      description:
        "See your key stats at a glance — active jobs, completed work, earnings, and ratings.",
      side: "bottom",
    },
  },
  {
    element: ".tm-dashboard__grid",
    popover: {
      title: "Recent Activity",
      description:
        "View your latest assignments, upcoming jobs, and recent payments all in one place.",
      side: "top",
    },
  },
  {
    element: '[data-tour-id="nav-service-requests"]',
    popover: {
      title: "Service Requests",
      description:
        "Head here to view all assigned jobs, submit work orders, and manage invoices.",
      side: "right",
    },
  },
];
