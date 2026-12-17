"use client";

import { useAuth } from "@store/auth.store";
import { authService } from "@services/auth";
import { useMutation } from "@tanstack/react-query";
import { useTenantActiveLease } from "@hooks/useTenantActiveLease";

export function useTenantOnboardingPayment(cuid: string) {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { activeLease: tenantLease, isLoading: isLoadingLease } =
    useTenantActiveLease(cuid, uid);
  const activeLease = tenantLease ?? null;

  const {
    mutate: chargeFirstPayment,
    isPending: isCharging,
    isSuccess: isCharged,
    isError: isChargeError,
    data: chargeResult,
  } = useMutation({
    mutationFn: () => authService.chargeFirstPayment(cuid),
  });

  return {
    activeLease,
    isLoadingLease,
    chargeFirstPayment,
    isCharging,
    isCharged,
    isChargeError,
    chargeResult: chargeResult ?? null,
  };
}
