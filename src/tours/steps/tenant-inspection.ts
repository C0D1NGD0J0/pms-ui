import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Your Inspection",
      description:
        "Complete your move-in or move-out inspection by documenting the condition of each room.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".inspection-detail-layout__main",
    popover: {
      title: "Room by Room",
      description:
        "Select a room from the list, rate its condition, take photos, and add notes. Complete all rooms to submit.",
      side: "bottom",
    },
  },
];
