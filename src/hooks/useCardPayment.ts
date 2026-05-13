"use client";

import { useState, useRef } from "react";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import type { PaymentListItem } from "@interfaces/payment.interface";

export function useCardPayment(cuid: string, uid: string) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const [confirmPayment, setConfirmPayment] =
    useState<PaymentListItem | null>(null);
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
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
        }),
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
        }),
      ]);
      setConfirmPaymentBoth(null);
      openNotification(
        "success",
        "Payment submitted",
        "Your payment has been submitted for processing."
      );
    },
    onError: (error: any) => {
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

  const handlePayWithCard = async (pytuid: string) => {
    setIsRedirecting(true);
    try {
      const successUrl = `${window.location.origin}/tenants/${cuid}/${uid}/payments/${pytuid}?payment_success=true`;
      const cancelUrl = window.location.href;
      const result = await paymentService.createCardPaymentSession(
        cuid,
        pytuid,
        successUrl,
        cancelUrl
      );
      if (result.data?.checkoutUrl) {
        window.location.href = result.data.checkoutUrl;
      } else {
        setIsRedirecting(false);
        openNotification("error", "Error", "Could not create checkout session.");
      }
    } catch (err: any) {
      setIsRedirecting(false);
      openNotification(
        "error",
        "Error",
        err?.response?.data?.message ?? "Could not initiate card payment."
      );
    }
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
