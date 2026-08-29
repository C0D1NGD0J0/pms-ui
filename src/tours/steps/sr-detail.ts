import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".mr-request-header",
    popover: {
      title: "Request Overview",
      description:
        "See the request title, status, priority, category, and property at a glance.",
      side: "bottom",
    },
  },
  {
    element: ".mr-request-header__actions",
    popover: {
      title: "Take Action",
      description:
        "Assign a vendor, mark work as done, finalize the request, or edit details from here.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: ".tabs-container",
    popover: {
      title: "Request Tabs",
      description:
        "Switch between the Overview, attached Media, and Work Order & Invoice details.",
      side: "bottom",
    },
  },
  {
    element: ".sidebar-layout__sidebar",
    popover: {
      title: "Property & Timeline",
      description:
        "View the property info, tenant details, access instructions, and a full timeline of every action taken.",
      side: "left",
    },
  },
];
