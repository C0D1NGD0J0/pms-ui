"use client";

import { useEffect, use } from "react";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useQueryClient } from "@tanstack/react-query";
import { useSubscriptionSync } from "@subscription/hooks/useInitSubscriptionPayment";

export interface PaymentSuccessLogic {
  cuid: string;
  isVerified: boolean;
}

export function usePaymentSuccessLogic(
  params: Promise<{ cuid: string }>
): PaymentSuccessLogic {
  const { cuid } = use(params);
  const { user, refreshUser } = useCurrentUser();
  const { syncFromStripe } = useSubscriptionSync();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Sync subscription status from Stripe, then refresh session
    syncFromStripe(cuid);
    queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    queryClient.invalidateQueries({ queryKey: ["entitlements"] });
    refreshUser();
  }, [cuid, queryClient, syncFromStripe, refreshUser]);

  const isVerified =
    !!user?.paymentProcessor?.chargesEnabled &&
    !!user?.paymentProcessor?.payoutsEnabled;

  return { cuid, isVerified };
}
