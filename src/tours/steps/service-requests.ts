import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Maintenance Hub",
      description:
        "All service requests from tenants land here. Track issues from report to resolution.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Create a Request",
      description:
        "Submit a service request on behalf of a tenant, or log an issue you've discovered during an inspection.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: ".card-grid-container",
    popover: {
      title: "Status Overview",
      description:
        "See open, in-progress, and completed requests at a glance. Pending invoices from vendors appear here too.",
      side: "bottom",
    },
  },
  {
    element: ".filter-options",
    popover: {
      title: "Filter Requests",
      description:
        "Narrow down by status, priority, or category. Combine filters to find exactly what you need.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".search-bar",
    popover: {
      title: "Quick Search",
      description:
        "Search by title or reference number to jump straight to a specific request.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: ".panel-alt-2",
    popover: {
      title: "Requests by Property",
      description:
        "Requests are grouped by property. Expand a row to see individual requests, their priority, status, and assigned vendor.",
      side: "top",
    },
  },
  {
    element: '[data-tour-id="nav-inspections"]',
    popover: {
      title: "Inspections",
      description:
        "Schedule property inspections to document conditions. Issues found can be turned into service requests.",
      side: "right",
    },
  },
];
