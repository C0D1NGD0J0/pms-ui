import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Your Command Center",
      description:
        "This is your dashboard — a real-time overview of your entire property portfolio.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".dashboard-insights",
    popover: {
      title: "Portfolio Metrics",
      description:
        "These cards show your key numbers: total properties, units, active leases, and occupancy rate.",
      side: "bottom",
    },
  },
  {
    element: ".dashboard-accent-panel--expiring",
    popover: {
      title: "Expiring Leases",
      description:
        "Stay ahead of renewals. Leases expiring in the next 30 days appear here so you can act early.",
      side: "left",
    },
  },
  {
    element: ".dashboard-accent-panel--service",
    popover: {
      title: "Maintenance Overview",
      description:
        "Track open service requests and response times. Click to see the full maintenance queue.",
      side: "top",
    },
  },
  {
    element: ".sidebar__dropdown",
    popover: {
      title: "Manage Users",
      description:
        "Invite and manage tenants, vendors, and staff from here. Each role has its own portal.",
      side: "right",
    },
  },
  {
    element: ".sidebar__bottom",
    popover: {
      title: "Theme & Settings",
      description:
        "Toggle between light and dark mode. Visit your profile for more preferences.",
      side: "right",
      align: "end",
    },
  },
];
