import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Properties Are Your Foundation",
      description:
        "Everything starts here — add your buildings and units before creating leases or inviting tenants.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".page-header__actions",
    popover: {
      title: "Add Your First Property",
      description:
        "Click here to add a property. You can enter address, units, amenities, and assign a property manager.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: '[data-tour-id="nav-leases"]',
    popover: {
      title: "Next: Create a Lease",
      description:
        "Once your property is set up, head to Leases to assign tenants and set rent terms.",
      side: "right",
    },
  },
];
