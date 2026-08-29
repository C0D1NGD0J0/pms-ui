import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Property Inspections",
      description:
        "Schedule and manage move-in, move-out, and routine inspections. Document conditions with photos and notes.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Schedule an Inspection",
      description:
        "Click here to schedule a new inspection — choose the type, select a lease, assign an inspector, and set a date.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Track Progress",
      description:
        "View inspections by status: scheduled, in progress, or completed. Click any inspection for the full room-by-room report.",
      side: "top",
    },
  },
  {
    element: '[data-tour-id="nav-inspections"]',
    popover: {
      title: "Quick Access",
      description:
        "You can always return to inspections from the sidebar. Tenants can also complete their own inspections from their portal.",
      side: "right",
    },
  },
];
