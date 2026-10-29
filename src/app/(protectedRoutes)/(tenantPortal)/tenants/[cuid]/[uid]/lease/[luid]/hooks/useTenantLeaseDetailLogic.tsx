"use client";

import { useCallback, use } from "react";
import { EventTypes } from "@services/events";
import { leaseService } from "@services/lease";
import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { useCardPayment } from "@hooks/useCardPayment";
import { useNotification } from "@hooks/useNotification";
import { useErrorHandler } from "@hooks/useErrorHandler";
import type { PaymentListItem } from "@interfaces/payment.interface";
import { PAYMENT_QUERY_KEYS, LEASE_QUERY_KEYS } from "@utils/constants";
import { useLeaseDocumentRows } from "@leases/hooks/useLeaseDocumentRows";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import type {
  SubmitRenewalRequestPayload,
  SubmitVacateRequestPayload,
  OffboardingStatus,
} from "@interfaces/offboarding.interface";
import {
  LeaseFinancialSummary,
  LeasePropertyDetail,
  LeaseDocumentItem,
  LeaseUnitDetails,
  LeaseDetailData,
  LeaseTypeEnum,
} from "@interfaces/lease.interface";

import { useTenantPaymentMethod } from "../../../payments/hooks/useTenantPaymentMethod";

export { LEASE_STATUS_BADGE_MAP as STATUS_BADGE_MAP } from "@utils/statusMaps";

export const formatLeaseType = (type: LeaseTypeEnum) =>
  type === LeaseTypeEnum.MONTH_TO_MONTH ? "Month-to-Month" : "Fixed Term";

interface TenantLeaseDetailLogicParams {
  params: Promise<{ cuid: string; uid: string; luid: string }>;
}

export function useTenantLeaseDetailLogic({
  params,
}: TenantLeaseDetailLogicParams) {
  const { cuid, uid, luid } = use(params);
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  const { data, isLoading, isError } = useQuery({
    enabled: !!cuid && !!luid,
    queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
    queryFn: () =>
      leaseService.getLeaseByLuid(cuid, luid, {
        meta: { includeFormattedData: true },
      }),
  });

  const lease =
    (data as { lease?: LeaseDetailData } | undefined)?.lease ?? null;
  const property =
    (data as { property?: LeasePropertyDetail } | undefined)?.property ?? null;
  const unit =
    (data as { unit?: LeaseUnitDetails } | undefined)?.unit ?? undefined;
  const documents =
    (data as { documents?: LeaseDocumentItem[] } | undefined)?.documents ?? [];
  const documentRows = useLeaseDocumentRows(documents);

  // The signed lease is stored after e-signing completes and arrives as a lease event
  useEvent(
    EventTypes.LEASE_UPDATED,
    useCallback(
      (event: { luid?: string; resourceUId?: string } | null) => {
        if (event?.luid === luid || event?.resourceUId === luid) {
          queryClient.invalidateQueries({
            queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
          });
        }
      },
      [queryClient, cuid, luid]
    )
  );

  const financialSummary =
    (data as { financialSummary?: LeaseFinancialSummary } | undefined)
      ?.financialSummary ?? null;

  const daysUntilExpiry = (lease as any)?.daysUntilExpiry ?? null;
  const isInGracePeriod = (lease as any)?.isInGracePeriod ?? false;
  const gracePeriodDaysRemaining =
    (lease as any)?.expiryGracePeriodDaysRemaining ?? 0;
  const isExpiringSoon = (lease as any)?.isExpiringSoon ?? false;

  const paymentsQueryKey = PAYMENT_QUERY_KEYS.getPayments(cuid, { luid });

  const { data: paymentsData } = useQuery({
    queryKey: paymentsQueryKey,
    queryFn: () => paymentService.listPayments(cuid, { luid, limit: 50 }),
    enabled: !!cuid && !!luid && !!lease,
    throwOnError: false,
  });
  const leasePayments: PaymentListItem[] = paymentsData?.data?.items ?? [];

  // Current month's rent payment
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const currentRent =
    leasePayments.find(
      (p) =>
        p.paymentType === "rent" &&
        p.period?.month === currentMonth &&
        p.period?.year === currentYear
    ) ?? null;

  const canPayNow =
    !!currentRent &&
    (currentRent.status === "pending" || currentRent.status === "failed");

  // ── Payment method ────────────────────────────────────────────────────────────
  const { paymentMethod } = useTenantPaymentMethod(cuid);

  // ── Card payment ──────────────────────────────────────────────────────────────
  const {
    confirmPayment,
    setConfirmPayment,
    isRedirecting,
    isPaying: isPayingCharge,
    handlePayNow: cardHandlePayNow,
    handleConfirmPay,
    handlePayWithCard,
  } = useCardPayment(cuid, uid);

  const handlePayNow = useCallback(() => {
    if (currentRent) cardHandlePayNow(currentRent);
  }, [currentRent, cardHandlePayNow]);

  const submitVacateRequestMutation = useMutation({
    mutationFn: (payload: SubmitVacateRequestPayload) =>
      leaseService.submitVacateRequest(cuid, luid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
      });
      openNotification(
        "success",
        "Request Submitted",
        "Your vacate request has been submitted for review."
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to submit vacate request."),
  });

  const handleSubmitVacateRequest = useCallback(
    async (payload: SubmitVacateRequestPayload) => {
      await submitVacateRequestMutation.mutateAsync(payload);
    },
    [submitVacateRequestMutation]
  );

  const submitRenewalRequestMutation = useMutation({
    mutationFn: (payload: SubmitRenewalRequestPayload) =>
      leaseService.submitRenewalRequest(cuid, luid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
      });
      openNotification(
        "success",
        "Request Submitted",
        "Your renewal request has been submitted for review."
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to submit renewal request."),
  });

  const handleSubmitRenewalRequest = useCallback(
    async (payload: SubmitRenewalRequestPayload) => {
      await submitRenewalRequestMutation.mutateAsync(payload);
    },
    [submitRenewalRequestMutation]
  );

  const { data: offboardingStatusData } = useQuery({
    queryKey: LEASE_QUERY_KEYS.getOffboardingStatus(cuid, luid),
    queryFn: () => leaseService.getOffboardingStatus(cuid, luid),
    enabled: !!cuid && !!luid && lease?.status === "terminated",
  });
  const offboardingStatus =
    (offboardingStatusData as { data?: OffboardingStatus } | undefined)?.data ??
    null;

  return {
    cuid,
    uid,
    luid,
    isLoading,
    isError,
    lease,
    property,
    unit,
    financialSummary,
    documentRows,
    leasePayments,
    currentRent,
    canPayNow,
    daysUntilExpiry,
    isExpiringSoon,
    isInGracePeriod,
    gracePeriodDaysRemaining,
    paymentMethod,
    confirmPayment,
    setConfirmPayment,
    isPayingCharge,
    isRedirecting,
    handlePayNow,
    handleConfirmPay,
    handlePayWithCard,
    handleSubmitVacateRequest,
    isSubmittingVacateRequest: submitVacateRequestMutation.isPending,
    handleSubmitRenewalRequest,
    isSubmittingRenewalRequest: submitRenewalRequestMutation.isPending,
    renewalRequest: lease?.renewalRequest ?? null,
    autoRenew: lease?.renewalOptions?.autoRenew ?? false,
    renewalTermMonths: lease?.renewalOptions?.renewalTermMonths ?? null,
    offboardingStatus,
  };
}
