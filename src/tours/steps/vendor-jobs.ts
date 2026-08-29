import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Job History",
      description:
        "View all jobs assigned to you and your team — past, current, and upcoming.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "All Jobs",
      description:
        "Filter by status to see active, completed, or cancelled jobs. Click any row for the full service request.",
      side: "top",
    },
  },
];
