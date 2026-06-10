"use client";

import { authService } from "@services/auth";
import { useEvent } from "@hooks/event/useEvent";
import { EventTypes } from "@services/events/eventSystem";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

const PAYMENT_METHOD_QUERY_KEY = (cuid: string) => [
  "tenant-payment-method",
  cuid,
];

export function useTenantPaymentMethod(cuid: string) {
  const queryClient = useQueryClient();

  useEvent(EventTypes.PAYMENT_METHOD_UPDATED, () => {
    queryClient.invalidateQueries({ queryKey: PAYMENT_METHOD_QUERY_KEY(cuid) });
  });

  const { data, isLoading } = useQuery({
    enabled: !!cuid,
    queryKey: PAYMENT_METHOD_QUERY_KEY(cuid),
    queryFn: () => authService.getPaymentMethod(cuid),
    staleTime: 5 * 60 * 1000,
    throwOnError: false,
  });

  const paymentMethod = data ?? null;

  const { mutate: removePaymentMethod, isPending: isRemoving } = useMutation({
    mutationFn: () => authService.removePaymentMethod(cuid),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_METHOD_QUERY_KEY(cuid),
      });
    },
  });

  const updatePaymentMethod = (returnUrl: string, cancelUrl: string) =>
    authService.setupPaymentIntent(cuid, returnUrl, cancelUrl, "bank");

  const setupCardPaymentMethod = (returnUrl: string, cancelUrl: string) =>
    authService.setupPaymentIntent(cuid, returnUrl, cancelUrl, "card");

  return {
    paymentMethod,
    isLoading,
    removePaymentMethod,
    isRemoving,
    updatePaymentMethod,
    setupCardPaymentMethod,
  };
}
