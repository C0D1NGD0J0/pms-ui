"use client";

import { useQuery } from "@tanstack/react-query";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";

export function useVendorEarnings(
  cuid: string,
  filters?: { page?: number; limit?: number }
) {
  return useQuery({
    enabled: !!cuid,
    queryKey: [
      ...PAYMENT_QUERY_KEYS.getPayments(cuid),
      "vendor-earnings",
      filters,
    ],
    queryFn: () => paymentService.getVendorEarnings(cuid, filters),
  });
}
