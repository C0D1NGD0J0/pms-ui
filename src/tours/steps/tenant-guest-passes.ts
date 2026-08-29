import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Guest Passes",
      description:
        "Create access codes for your visitors. Security will validate the code when they arrive.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Invite a Visitor",
      description:
        "Click here to generate a guest pass. You can send the code via SMS or email.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Your Passes",
      description:
        "View all your guest passes — active, used, and expired. Click any row for full details.",
      side: "top",
    },
  },
];
