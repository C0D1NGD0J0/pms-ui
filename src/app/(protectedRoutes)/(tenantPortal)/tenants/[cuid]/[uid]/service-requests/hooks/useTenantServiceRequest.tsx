"use client";

import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { useCardPayment } from "@hooks/useCardPayment";
import { useCallback, useEffect, useRef } from "react";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { EventTypes } from "@services/events/eventSystem";
import { maintenanceService } from "@services/maintenance";
import { MAINTENANCE_QUERY_KEYS, PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import type {
  CancelMaintenancePayload,
  MaintenanceRequest,
} from "@interfaces/maintenanceRequest.interface";

import { useTenantPaymentMethod } from "../../payments/hooks/useTenantPaymentMethod";

export function useTenantServiceRequest(
  cuid: string,
  mruid: string,
  uid: string
) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  const queryKey = MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid);

  // Unwrapped, like the edit form and the PM pages that share this key
  const { data, isLoading, isFetching } = useQuery({
    queryKey,
    queryFn: async () => {
      const res = await maintenanceService.getRequest(cuid, mruid);
      return (res as { data: MaintenanceRequest }).data;
    },
    enabled: !!cuid && !!mruid,
    throwOnError: false,
    // Edits and media uploads mark this stale from other pages — refetch on mount
    refetchOnMount: true,
  });

  const request: MaintenanceRequest | null = data ?? null;

  // Refetch when SSE notifies of changes (e.g. vendor accepts, work order submitted).
  // eventData is null when triggered by a my-notifications push (no mruid available),
  // so also invalidate on null to handle those blanket maintenance refresh signals.
  useEvent(
    EventTypes.MAINTENANCE_UPDATED,
    useCallback(
      (eventData: any) => {
        if (
          eventData === null ||
          eventData?.mruid === mruid ||
          eventData?.resourceUId === mruid
        ) {
          queryClient.invalidateQueries({ queryKey });
        }
      },
      [queryClient, mruid, queryKey]
    )
  );

  // ── Linked payment (only when invoice is approved and tenant is billed) ──────
  const isBillableApproved =
    !!request?.isBillable && request?.invoice?.status === "approved";

  const paymentQueryKey = PAYMENT_QUERY_KEYS.getPayments(cuid, {
    maintenanceRequestUid: mruid,
    status: "pending,overdue",
  });

  const { data: paymentData } = useQuery({
    queryKey: paymentQueryKey,
    queryFn: () =>
      paymentService.listPayments(cuid, {
        maintenanceRequestUid: mruid,
        status: "pending,overdue",
        limit: 1,
      }),
    enabled: !!cuid && !!mruid && isBillableApproved,
    throwOnError: false,
  });

  const linkedPayment = (paymentData as any)?.data?.items?.[0] ?? null;

  // Clear stale payment data after tenant pays (webhook confirmation)
  useEvent(
    EventTypes.PAYMENT_UPDATED,
    useCallback(
      (eventData: any) => {
        if (eventData?.mruid === mruid || !eventData?.mruid) {
          queryClient.invalidateQueries({ queryKey });
          queryClient.invalidateQueries({ queryKey: paymentQueryKey });
          queryClient.invalidateQueries({
            queryKey: MAINTENANCE_QUERY_KEYS.getStats(cuid),
          });
        }
      },
      [queryClient, mruid, cuid, queryKey, paymentQueryKey]
    )
  );

  // ── Auto-ensure charge when billable invoice approved but no charge yet ───────
  const ensuredRef = useRef(false);
  const { mutate: ensureCharge } = useMutation({
    mutationFn: () => paymentService.ensureMaintenanceCharge(cuid, mruid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQueryKey });
    },
  });

  useEffect(() => {
    if (
      isBillableApproved &&
      !linkedPayment &&
      !ensuredRef.current &&
      paymentData !== undefined &&
      request?.invoice?.amountInCents
    ) {
      ensuredRef.current = true;
      ensureCharge();
    }
  }, [isBillableApproved, linkedPayment, paymentData, request, ensureCharge]);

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
  } = useCardPayment(cuid, uid, {
    cardSuccessUrl: (pytuid: string) =>
      `${typeof window !== "undefined" ? window.location.origin : ""}/tenants/${cuid}/${uid}/service-requests/${mruid}?payment_success=true&pytuid=${pytuid}`,
    cardCancelUrl: () =>
      `${typeof window !== "undefined" ? window.location.origin : ""}/tenants/${cuid}/${uid}/service-requests/${mruid}?payment_cancelled=true`,
  });

  const handlePayNow = useCallback(() => {
    if (linkedPayment) cardHandlePayNow(linkedPayment);
  }, [linkedPayment, cardHandlePayNow]);

  // ── Cancel ────────────────────────────────────────────────────────────────────
  const cancelMutation = useMutation({
    mutationFn: (payload: CancelMaintenancePayload) =>
      maintenanceService.cancelRequest(cuid, mruid, { reason: payload.reason }),
    onSuccess: () => {
      openNotification(
        "success",
        "Request Cancelled",
        "Your service request has been cancelled."
      );
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getStats(cuid),
      });
    },
    onError: (error) =>
      handleMutationError(error, "Failed to cancel the request."),
  });

  return {
    request,
    isLoading,
    isFetching,
    cancelRequest: (payload: CancelMaintenancePayload) =>
      cancelMutation.mutate(payload),
    isCancelling: cancelMutation.isPending,
    // Payment
    linkedPayment,
    paymentMethod,
    confirmPayment,
    setConfirmPayment,
    isPayingCharge,
    isRedirecting,
    handlePayNow,
    handleConfirmPay,
    handlePayWithCard,
    showPayNow: isBillableApproved && !!linkedPayment,
  };
}
