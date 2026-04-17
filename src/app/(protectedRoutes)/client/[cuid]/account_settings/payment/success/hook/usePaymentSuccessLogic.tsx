"use client";

import { useEffect, use } from "react";
import { useCurrentUser } from "@hooks/useCurrentUser";

export interface PaymentSuccessLogic {
  cuid: string;
  isVerified: boolean;
}

export function usePaymentSuccessLogic(
  params: Promise<{ cuid: string }>
): PaymentSuccessLogic {
  const { cuid } = use(params);
  const { user, refreshUser } = useCurrentUser();

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const isVerified =
    !!user?.paymentProcessor?.chargesEnabled &&
    !!user?.paymentProcessor?.payoutsEnabled;

  return { cuid, isVerified };
}
