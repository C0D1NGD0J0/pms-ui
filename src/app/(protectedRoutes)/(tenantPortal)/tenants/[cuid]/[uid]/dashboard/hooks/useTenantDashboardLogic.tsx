"use client";

import { leaseService } from "@services/lease";
import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { useNotification } from "@hooks/useNotification";
import { useGetClientTenant } from "@users/tenants/hooks";
import { EventTypes } from "@services/events/eventSystem";
import { useCallback, useState, useMemo, use } from "react";
import { PaymentListItem } from "@interfaces/payment.interface";
import { LeaseStatusEnum, LeaseListItem } from "@interfaces/lease.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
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
  const { openNotification } = useNotification();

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
  const activeLease = leases.find((l) => l.status === LeaseStatusEnum.ACTIVE);
  const metrics = tenant?.tenantMetrics;

  const { data: activeLeaseDetail } = useQuery({
    enabled: !!activeLease?.luid,
    queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, activeLease?.luid ?? ""),
    queryFn: () => leaseService.getLeaseByLuid(cuid, activeLease!.luid),
    staleTime: 5 * 60 * 1000,
  });

  const financialSummary = activeLeaseDetail?.financialSummary ?? null;

  const totalMonthlyRent =
    financialSummary?.rentAmountRaw ?? activeLease?.rentAmount ?? 0;

  const tenantMongoId = tenant?.profile?.id;

  const { data: pendingPaymentsData } = useQuery({
    enabled: !!cuid && !!activeLease && !!tenantMongoId,
    queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid, {
      status: "pending",
      limit: 1,
      tenantId: tenantMongoId,
    }),
    queryFn: () =>
      paymentService.listPayments(cuid, {
        status: "pending",
        limit: 1,
        tenantId: tenantMongoId!,
      }),
  });
  const firstPendingPayment = pendingPaymentsData?.data?.items?.[0] ?? null;

  const { paymentMethod, isLoading: isLoadingMethod } =
    useTenantPaymentMethod(cuid);

  const showUpcomingBanner = !!activeLease && !firstPendingPayment;

  const nextDueDate = useMemo(() => {
    if (!activeLease?.rentDueDay) return null;
    const today = new Date();
    const candidate = new Date(
      today.getFullYear(),
      today.getMonth(),
      activeLease.rentDueDay
    );
    return candidate >= today
      ? candidate
      : new Date(
          today.getFullYear(),
          today.getMonth() + 1,
          activeLease.rentDueDay
        );
  }, [activeLease]);

  useEvent(
    EventTypes.PAYMENT_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid, {
          status: "pending",
          limit: 1,
          tenantId: tenantMongoId,
        }),
      });
      // Refresh tenant metrics (Total Rent Paid, On-Time Rate, etc.)
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.getClientTenant(cuid, uid),
      });
    }, [queryClient, cuid, uid, tenantMongoId])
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

  const [confirmPayment, setConfirmPayment] = useState<PaymentListItem | null>(
    null
  );

  const { mutate: payCharge, isPending: isPayingFirst } = useMutation({
    mutationFn: (pytuid: string) => paymentService.payCharge(cuid, pytuid),
    onSuccess: () => {
      setConfirmPayment(null);
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid, {
          status: "pending",
          limit: 1,
          tenantId: tenantMongoId,
        }),
      });
      openNotification(
        "success",
        "Payment Initiated",
        "Your bank account will be debited shortly."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Payment Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Could not process payment."
      );
    },
  });

  const handleDashboardPayNow = () => {
    if (firstPendingPayment) setConfirmPayment(firstPendingPayment);
  };

  const handleDashboardConfirmPay = () => {
    if (confirmPayment) payCharge(confirmPayment.pytuid);
  };

  return {
    tenant,
    isLoading: isLoadingTenant || isLoadingLeases,
    activeLease,
    totalMonthlyRent,
    financialSummary,
    metrics,
    firstName: tenant?.profile?.firstName || "Tenant",
    firstPendingPayment,
    showUpcomingBanner,
    nextDueDate,
    paymentMethod,
    isLoadingMethod,
    confirmPayment,
    setConfirmPayment,
    isPayingFirst,
    handleDashboardPayNow,
    handleDashboardConfirmPay,
    cuid,
    uid,
  };
}
