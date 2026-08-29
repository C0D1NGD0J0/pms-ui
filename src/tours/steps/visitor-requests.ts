import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Visitor Requests",
      description:
        "Manage guest passes for your properties. Create, track, and validate visitor access codes.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Create a Guest Pass",
      description:
        "Generate a one-time access code for a visitor. Send it via SMS or email — security staff can validate it on arrival.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: ".card-grid-container",
    popover: {
      title: "Pass Overview",
      description:
        "See how many passes are active, pending, used, or expired across all your properties.",
      side: "bottom",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Guest Pass List",
      description:
        "Browse all passes grouped by property, view expected visitors for today, or validate a code manually.",
      side: "top",
    },
  },
];
