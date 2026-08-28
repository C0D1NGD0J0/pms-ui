import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".employee-header",
    popover: {
      title: "Vendor Profile",
      description:
        "View this vendor's business info, status, and performance stats like completed jobs and ratings.",
      side: "bottom",
    },
  },
  {
    element: ".employee-tabs",
    popover: {
      title: "Vendor Details",
      description:
        "Switch between Overview, Team Members, Projects, Reviews, Documents, and Contact info.",
      side: "top",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Vendor Actions",
      description:
        "Edit the vendor's profile or navigate back to the vendor list.",
      side: "bottom",
      align: "end",
    },
  },
];
