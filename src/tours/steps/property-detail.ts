import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Property Overview",
      description:
        "View all details about this property — units, leases, maintenance history, and documents.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".sidebar-layout__sidebar",
    popover: {
      title: "Quick Info Sidebar",
      description:
        "The sidebar shows active lease details, assigned staff, and key property stats at a glance.",
      side: "left",
    },
  },
  {
    element: ".tabs-container",
    popover: {
      title: "Explore Tabs",
      description:
        "Switch between tabs to view units, lease history, service requests, inspections, payments, and documents.",
      side: "bottom",
    },
  },
];
