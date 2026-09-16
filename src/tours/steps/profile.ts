import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".employee-header",
    popover: {
      title: "Your Profile",
      description:
        "This is your profile header — it shows your name, role, and key account details at a glance.",
      side: "bottom",
      align: "center",
    },
  },
  {
    element: ".employee-tabs",
    popover: {
      title: "Profile Tabs",
      description:
        "Switch between Overview and Settings to view your personal info, notification preferences, and account configuration.",
      side: "top",
      align: "start",
    },
  },
  {
    element: ".panel:first-child",
    popover: {
      title: "Account Settings",
      description:
        "View your theme, language, timezone, login type, and privacy consent status here.",
      side: "bottom",
      align: "start",
    },
    onHighlightStarted: () => {
      const settingsTab = document.querySelector(
        '[data-tab="settings"]'
      ) as HTMLElement | null;
      settingsTab?.click();
    },
  },
  {
    element: ".panel:nth-child(2)",
    popover: {
      title: "Notification Preferences",
      description:
        "Check which notification channels are enabled — email, in-app, SMS, and category-specific alerts.",
      side: "top",
      align: "start",
    },
  },
  {
    element: ".panel:last-child",
    popover: {
      title: "Guided Tours",
      description:
        "Already seen a tour? Reset them here to replay on your next visit to each page.",
      side: "top",
      align: "start",
    },
  },
];
