import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Vendor Management",
      description:
        "Manage your service providers — plumbers, electricians, contractors, and more.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Add a Vendor",
      description:
        "Invite a new vendor to your organization. They'll get their own portal to manage assigned jobs and invoices.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: ".card-grid-container",
    popover: {
      title: "Vendor Overview",
      description:
        "See your total vendors, business types, services offered, and how many are currently active.",
      side: "bottom",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Vendor Directory",
      description:
        "Browse all vendors, view their specialties, and click any row to see their profile, team, and job history.",
      side: "top",
    },
  },
];
