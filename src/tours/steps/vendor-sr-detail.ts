import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Service Request Assignment",
      description:
        "This request has been assigned to you. Review the details, submit a work order, and track progress.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Request & Property Info",
      description:
        "View the issue description, property details, access instructions, and any attached photos.",
      side: "bottom",
    },
  },
  {
    element: ".mr-request-header__actions",
    popover: {
      title: "Take Action",
      description:
        "Mark work as done, submit your invoice, or view the work order details.",
      side: "bottom",
      align: "end",
    },
  },
];
