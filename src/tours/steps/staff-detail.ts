import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".employee-header",
    popover: {
      title: "Employee Profile",
      description:
        "View this employee's role, department, status, and key stats like assigned properties and completed tasks.",
      side: "bottom",
    },
  },
  {
    element: ".employee-tabs",
    popover: {
      title: "Profile Tabs",
      description:
        "Switch between Overview, Contact info, assigned Properties, Maintenance history, and Documents.",
      side: "top",
    },
  },
];
