import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Account Settings",
      description:
        "Manage your organization's profile, preferences, team access, and billing from here.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".settings-sidebar",
    popover: {
      title: "Settings Navigation",
      description:
        "Use the sidebar to switch between sections — Profile, Preferences, Admin Users, Tenant Features, Subscription, and more.",
      side: "right",
    },
  },
  {
    element: ".settings-main",
    popover: {
      title: "Settings Details",
      description:
        "Each section opens here. Changes are auto-saved as you go — watch the status bar at the top for confirmation.",
      side: "left",
    },
  },
];
