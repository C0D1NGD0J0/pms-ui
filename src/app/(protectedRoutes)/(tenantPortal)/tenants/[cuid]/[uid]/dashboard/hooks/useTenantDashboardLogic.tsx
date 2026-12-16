"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { leaseService } from "@services/lease";
import { useEvent } from "@hooks/event/useEvent";
import { useCallback, useMemo, use } from "react";
import { paymentService } from "@services/payment";
import { useCardPayment } from "@hooks/useCardPayment";
import { useGetClientTenant } from "@users/tenants/hooks";
import { EventTypes } from "@services/events/eventSystem";
import { useLeaseFacilityAccount } from "@hooks/useFacility";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { PaymentRecordStatus } from "@interfaces/payment.interface";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import { LeaseStatusEnum, LeaseListItem } from "@interfaces/lease.interface";
import {
  PAYMENT_QUERY_KEYS,
  LEASE_QUERY_KEYS,
  USER_QUERY_KEYS,
} from "@utils/constants";

import { useTenantPaymentMethod } from "../../payments/hooks/useTenantPaymentMethod";

interface TenantDashboardLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantDashboardLogic({
  params,
}: TenantDashboardLogicParams) {
  const { cuid, uid } = use(params);
  const queryClient = useQueryClient();

  const { tenant, isLoading: isLoadingTenant } = useGetClientTenant(cuid, uid);

  const { data: leaseData, isLoading: isLoadingLeases } = useQuery({
    enabled: !!cuid && !!uid,
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, {
      filter: { tenantId: uid },
    }),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, { filter: { tenantId: uid } }),
  });

  const leases: LeaseListItem[] = leaseData?.items ?? [];
  const rawActiveLease = leases.find(
    (l) => l.status === LeaseStatusEnum.ACTIVE
  );

  // Find the most recent expired/terminated lease (for post-expiry UX)
  const mostRecentExpiredLease = useMemo(() => {
    const expiredLeases = leases.filter(
      (l) =>
        l.status === LeaseStatusEnum.EXPIRED ||
        l.status === LeaseStatusEnum.TERMINATED
    );
    if (expiredLeases.length === 0) return undefined;
    return expiredLeases.sort(
      (a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime()
    )[0];
  }, [leases]);

  const activeLease = rawActiveLease ?? undefined;

  const metrics = tenant?.tenantMetrics;

  // Facility wallet: the dashboard only warns when it's low or owing
  const { hasFeature } = useEntitlements();
  const { data: facilityAccount } = useLeaseFacilityAccount(
    cuid,
    activeLease?.luid ?? "",
    1,
    hasFeature("facilityWallet")
  );
  const facilityStatus = facilityAccount?.enabled
    ? facilityAccount.status
    : null;

  const { data: activeLeaseDetail } = useQuery({
    enabled: !!activeLease?.luid,
    queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, activeLease?.luid ?? ""),
    queryFn: () => leaseService.getLeaseByLuid(cuid, activeLease!.luid),
    staleTime: 5 * 60 * 1000,
  });

  const financialSummary = activeLeaseDetail?.financialSummary ?? null;

  const totalMonthlyRent =
    financialSummary?.rentAmountRaw ?? activeLease?.rentAmount ?? 0;

  // The API scopes a tenant's payment list to their own payments, so no tenant filter is sent
  const { data: actionablePaymentsData } = useQuery({
    enabled: !!cuid && !!activeLease,
    queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid, {
      status: "pending,overdue,failed",
      limit: 1,
      sortDirection: "asc",
    }),
    queryFn: () =>
      paymentService.listPayments(cuid, {
        status: "pending,overdue,failed",
        limit: 1,
        sortDirection: "asc",
      }),
  });
  const firstActionablePayment =
    actionablePaymentsData?.data?.items?.[0] ?? null;

  const { paymentMethod, isLoading: isLoadingMethod } =
    useTenantPaymentMethod(cuid);

  // Use the API-computed next payment date (respects lease endDate/terminationDate)
  const nextDueDate = financialSummary?.nextPaymentDate
    ? new Date(financialSummary.nextPaymentDate)
    : null;

  // Only show the upcoming rent banner when rent is due within 7 days
  const showUpcomingBanner = useMemo(() => {
    if (!activeLease || firstActionablePayment || !nextDueDate) return false;
    const now = new Date();
    const daysUntilDue = Math.ceil(
      (nextDueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysUntilDue >= 0 && daysUntilDue <= 7;
  }, [activeLease, firstActionablePayment, nextDueDate]);

  useEvent(
    EventTypes.PAYMENT_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid, {
          status: "pending,overdue,failed",
          limit: 1,
        }),
      });
      // Refresh tenant metrics (Total Rent Paid, On-Time Rate, etc.)
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.getClientTenant(cuid, uid),
      });
    }, [queryClient, cuid, uid])
  );

  useEvent(
    EventTypes.LEASE_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, {
          filter: { tenantId: uid },
        }),
      });
      if (activeLease?.luid) {
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, activeLease.luid),
        });
      }
    }, [queryClient, cuid, uid, activeLease?.luid])
  );

  const {
    confirmPayment,
    setConfirmPayment,
    isRedirecting: isDashboardRedirecting,
    isPaying: isPayingFirst,
    handlePayNow: cardHandlePayNow,
    handleConfirmPay: handleDashboardConfirmPay,
    handlePayWithCard,
  } = useCardPayment(cuid, uid);

  const handleDashboardPayNow = () => {
    if (firstActionablePayment) cardHandlePayNow(firstActionablePayment);
  };

  const handleDashboardPayWithCard = () => {
    if (confirmPayment) handlePayWithCard(confirmPayment.pytuid);
  };

  useTour(TourId.TENANT_WELCOME, { waitForSelector: ".tm-dashboard__hero" });

  const actionablePaymentBannerType =
    firstActionablePayment !== null &&
    (firstActionablePayment.status === PaymentRecordStatus.OVERDUE ||
      firstActionablePayment.status === PaymentRecordStatus.FAILED ||
      !!firstActionablePayment.failure?.reason ||
      (firstActionablePayment.status === PaymentRecordStatus.PENDING &&
        !!firstActionablePayment.dueDate &&
        new Date(firstActionablePayment.dueDate) < new Date()))
      ? ("error" as const)
      : ("warning" as const);

  return {
    facilityStatus,
    hasServiceRequests: hasFeature("maintenanceRequestService"),
    hasInspections: hasFeature("inspectionService"),
    tenant,
    isLoading: isLoadingTenant || isLoadingLeases,
    activeLease,
    totalMonthlyRent,
    financialSummary,
    metrics,
    firstName: tenant?.profile?.firstName || "Tenant",
    firstActionablePayment,
    actionablePaymentBannerType,
    showUpcomingBanner,
    nextDueDate,
    paymentMethod,
    isLoadingMethod,
    confirmPayment,
    setConfirmPayment,
    isPayingFirst,
    handleDashboardPayNow,
    handleDashboardConfirmPay,
    handleDashboardPayWithCard,
    isDashboardRedirecting,
    cuid,
    uid,
    vacateRequest: activeLeaseDetail?.lease?.vacateRequest ?? null,
    mostRecentExpiredLease,
    renewalRequest: activeLeaseDetail?.lease?.renewalRequest ?? null,
    autoRenew: activeLeaseDetail?.lease?.renewalOptions?.autoRenew ?? false,
    renewalTermMonths:
      activeLeaseDetail?.lease?.renewalOptions?.renewalTermMonths ?? null,
  };
}
