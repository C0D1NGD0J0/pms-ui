import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Grow Your Team",
      description:
        "Invite tenants, staff members, and service vendors to collaborate on your properties.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Pending Invitations",
      description:
        "Track the status of sent invitations — see who has accepted, who is still pending, and resend if needed.",
      side: "bottom",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Invite Users",
      description:
        "Click here to invite tenants, staff, or vendors. Send individual invites or upload a CSV for bulk onboarding.",
      side: "bottom",
      align: "end",
    },
  },
];
