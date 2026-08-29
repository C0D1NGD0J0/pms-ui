import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Service Request Details",
      description:
        "Track this request from submission to resolution — assign vendors, approve work orders, and process invoices.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".tabs-container",
    popover: {
      title: "Overview, Media & Work Orders",
      description:
        "Switch between the request overview, attached photos/files, and the work order & invoice tab.",
      side: "bottom",
    },
  },
  {
    element: ".sidebar-layout__sidebar",
    popover: {
      title: "Property & Timeline",
      description:
        "The sidebar shows the property info, tenant details, and a full timeline of every action taken on this request.",
      side: "left",
    },
  },
];
