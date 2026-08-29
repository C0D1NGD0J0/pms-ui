import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Inspection Report",
      description:
        "Review the full inspection — room-by-room condition assessments, photos, and notes.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".inspection-detail-layout",
    popover: {
      title: "Room Navigation",
      description:
        "Browse rooms on the left, view condition details and photos on the right. Rate items and add notes for each room.",
      side: "bottom",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Inspection Actions",
      description:
        "Complete the review, approve or reject the inspection, generate a report, or run AI analysis.",
      side: "bottom",
      align: "end",
    },
  },
];
