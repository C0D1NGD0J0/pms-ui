import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Your Service Request",
      description:
        "Track the status of your maintenance request. Add notes, upload photos, and communicate with your property manager.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Request Details & Notes",
      description:
        "View the request details, any notes from your property manager, and the work timeline.",
      side: "bottom",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Add Notes or Cancel",
      description:
        "Add a note to provide more details, or cancel the request if the issue is resolved.",
      side: "bottom",
      align: "end",
    },
  },
];
