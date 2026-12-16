"use client";

import { authService } from "@services/auth";
import { useEvent } from "@hooks/event/useEvent";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { EventTypes } from "@services/events/eventSystem";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

export function useTenantPaymentMethod(cuid: string) {
  const queryClient = useQueryClient();

  useEvent(EventTypes.PAYMENT_METHOD_UPDATED, () => {
    queryClient.invalidateQueries({
      queryKey: PAYMENT_QUERY_KEYS.getTenantPaymentMethod(cuid),
    });
  });

  const { data, isLoading } = useQuery({
    enabled: !!cuid,
    queryKey: PAYMENT_QUERY_KEYS.getTenantPaymentMethod(cuid),
    queryFn: () => authService.getPaymentMethod(cuid),
    staleTime: 5 * 60 * 1000,
    throwOnError: false,
  });

  const paymentMethod = data ?? null;

  const { mutate: removePaymentMethod, isPending: isRemoving } = useMutation({
    mutationFn: () => authService.removePaymentMethod(cuid),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getTenantPaymentMethod(cuid),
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
