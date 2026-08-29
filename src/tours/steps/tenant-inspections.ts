import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Your Inspections",
      description:
        "View scheduled and completed inspections for your unit. Complete move-in and move-out inspections from here.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Inspection List",
      description:
        "See all inspections, their type, and status. Click any row to view the full room-by-room report or complete a pending inspection.",
      side: "top",
    },
  },
];
