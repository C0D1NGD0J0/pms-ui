"use client";

import { use } from "react";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { useQuery } from "@tanstack/react-query";
import { LEASE_QUERY_KEYS, PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useGetClientTenant } from "@users/tenants/hooks";
import { LeaseStatusEnum, LeaseListItem } from "@interfaces/lease.interface";

interface TenantDashboardLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantDashboardLogic({ params }: TenantDashboardLogicParams) {
  const { cuid, uid } = use(params);

  const { tenant, isLoading: isLoadingTenant } = useGetClientTenant(cuid, uid);

  const { data: leaseData, isLoading: isLoadingLeases } = useQuery({
    enabled: !!cuid && !!uid,
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, { filter: { tenantId: uid } }),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, { filter: { tenantId: uid } }),
  });

  const leases: LeaseListItem[] = leaseData?.items ?? [];
  const activeLease = leases.find((l) => l.status === LeaseStatusEnum.ACTIVE);
  const metrics = tenant?.tenantMetrics;

  const { data: pendingPaymentsData } = useQuery({
    enabled: !!cuid && !!activeLease,
    queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid, { status: "pending", limit: 1 }),
    queryFn: () => paymentService.listPayments(cuid, { status: "pending", limit: 1 }),
  });
  const firstPendingPayment = pendingPaymentsData?.data?.items?.[0] ?? null;

  return {
    tenant,
    isLoading: isLoadingTenant || isLoadingLeases,
    activeLease,
    metrics,
    firstName: tenant?.profile?.firstName || "Tenant",
    firstPendingPayment,
    cuid,
    uid,
  };
}
