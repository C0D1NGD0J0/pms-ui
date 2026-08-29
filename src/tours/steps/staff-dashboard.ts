import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".tm-dashboard__hero",
    popover: {
      title: "Welcome to Your Dashboard",
      description:
        "This is your personal workspace, tailored to your department and role.",
      side: "bottom",
    },
  },
  {
    element: ".tm-dashboard__stats",
    popover: {
      title: "Your Stats at a Glance",
      description:
        "These cards show the metrics that matter most to your department — open tickets, pending tasks, and completion rates.",
      side: "bottom",
    },
  },
  {
    element: ".tm-dashboard__grid",
    popover: {
      title: "Your Assigned Work",
      description:
        "Recent jobs and tasks assigned to you appear here. Click any item to view details and take action.",
      side: "top",
    },
  },
  {
    element: ".sidebar__bottoms",
    popover: {
      title: "Your Account",
      description:
        "Access your profile, payments, and settings from here. Use the sidebar above to navigate features available to your department.",
      side: "right",
      align: "end",
    },
  },
];
