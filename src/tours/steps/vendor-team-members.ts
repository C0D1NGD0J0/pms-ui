import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Team Members",
      description:
        "Manage your technicians and crew. Add team members so you can assign them to specific jobs.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Your Team",
      description:
        "View all team members, their contact info, and status. Add or remove members as your team changes.",
      side: "top",
    },
  },
];
