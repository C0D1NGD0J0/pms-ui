import type { TourStep } from "../types";

export const steps: TourStep[] = [
  {
    element: ".page-header",
    popover: {
      title: "Payment Details",
      description:
        "View the full breakdown of this payment — amount, fees, status, and payment method.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: ".panels",
    popover: {
      title: "Payment Breakdown",
      description:
        "See the base rent, any fees or taxes, and your total due. The timeline below shows the payment history.",
      side: "bottom",
    },
  },
];
