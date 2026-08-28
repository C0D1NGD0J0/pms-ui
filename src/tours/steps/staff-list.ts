import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Employee Management",
      description:
        "View and manage all staff members and managers in your organization.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Add an Employee",
      description:
        "Invite a new staff member or manager. They'll receive an email to set up their account.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: ".card-grid-container",
    popover: {
      title: "Team Overview",
      description:
        "See your total headcount, department breakdown, and the split between staff and managers.",
      side: "bottom",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Employee Directory",
      description:
        "Browse your team, filter by department or role, and click any row to view their full profile.",
      side: "top",
    },
  },
];
