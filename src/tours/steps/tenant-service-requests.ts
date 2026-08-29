import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Your Service Requests",
      description:
        "Track all your maintenance requests — from submission to resolution.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Report an Issue",
      description:
        "Click here to submit a new maintenance request. Add photos and a description so your property manager can respond quickly.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Request History",
      description:
        "View all your requests, their current status, and any updates from your property manager.",
      side: "top",
    },
  },
];
