"use client";

import { useAuth } from "@store/auth.store";
import { authService } from "@services/auth";
import { leaseService } from "@services/lease";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LeaseStatusEnum, LeaseListItem } from "@interfaces/lease.interface";

export function useTenantOnboardingPayment(cuid: string) {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: leaseData, isLoading: isLoadingLease } = useQuery({
    enabled: !!cuid && !!uid,
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, {
      filter: { tenantId: uid },
    }),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, { filter: { tenantId: uid } }),
    staleTime: 5 * 60 * 1000,
  });

  const items: LeaseListItem[] = (leaseData as any)?.items ?? [];
  const activeLease =
    items.find((l) => l.status === LeaseStatusEnum.ACTIVE) ?? null;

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
