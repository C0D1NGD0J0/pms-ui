"use client";

import { useState, useRef } from "react";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import type { PaymentListItem } from "@interfaces/payment.interface";

export function useCardPayment(
  cuid: string,
  uid: string,
  opts?: { cardSuccessUrl?: string }
) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  const [confirmPayment, setConfirmPayment] = useState<PaymentListItem | null>(
    null
  );
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Ref so mutationFn always reads the latest pytuid even if state hasn't flushed
  const confirmPaymentRef = useRef<PaymentListItem | null>(null);

  const setConfirmPaymentBoth = (p: PaymentListItem | null) => {
    confirmPaymentRef.current = p;
    setConfirmPayment(p);
  };

  const { mutate: payChargeMutate, isPending: isPaying } = useMutation({
    mutationFn: () =>
      paymentService.payCharge(cuid, confirmPaymentRef.current!.pytuid),
    onSuccess: async () => {
      // Remove cached payment lists so banners disappear immediately —
      // the Payment doc is still "pending" until the Stripe webhook fires,
      // so a refetch would show the old state. removeQueries clears the
      // cache; the SSE-driven refetch restores correct data once the
      // webhook confirms.
      queryClient.removeQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
      });
      setConfirmPaymentBoth(null);
      openNotification(
        "success",
        "Payment submitted",
        "Your payment has been submitted for processing."
      );
    },
    onError: (error: any) => {
      // Invalidate cache on failure too — the backend may have incremented
      // retryCount, so the list and detail views need a fresh fetch to reflect
      // the new state and correctly disable the retry button if maxed out.
      const failedPytuid = confirmPaymentRef.current?.pytuid;
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
      });
      if (failedPytuid) {
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, failedPytuid),
        });
      }
      setConfirmPaymentBoth(null);
      openNotification(
        "error",
        "Payment failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to process payment. Please try again."
      );
    },
  });

  const handlePayNow = (payment: PaymentListItem) => {
    setConfirmPaymentBoth(payment);
  };

  const handleConfirmPay = () => {
    if (!confirmPaymentRef.current) return;
    payChargeMutate();
  };

  const cardPaymentMutation = useMutation({
    mutationFn: (pytuid: string) => {
      const successUrl =
        opts?.cardSuccessUrl ??
        `${window.location.origin}/tenants/${cuid}/${uid}/payments/${pytuid}?payment_success=true`;
      const cancelUrl = window.location.href;
      return paymentService.createCardPaymentSession(
        cuid,
        pytuid,
        successUrl,
        cancelUrl
      );
    },
    onSuccess: (result) => {
      if (result.data?.checkoutUrl) {
        window.location.href = result.data.checkoutUrl;
      } else {
        setIsRedirecting(false);
        openNotification(
          "error",
          "Error",
          "Could not create checkout session."
        );
      }
    },
    onError: (error) => {
      setIsRedirecting(false);
      handleMutationError(error, "Could not initiate card payment.");
    },
  });

  const handlePayWithCard = (pytuid: string) => {
    setIsRedirecting(true);
    cardPaymentMutation.mutate(pytuid);
  };

  return {
    confirmPayment,
    setConfirmPayment: setConfirmPaymentBoth,
    isRedirecting,
    isPaying,
    handlePayNow,
    handleConfirmPay,
    handlePayWithCard,
  };
}
