"use client";

import { useTranslations } from "next-intl";
import { authService } from "@services/auth";
import { paymentService } from "@services/payment";
import { useEffect, useState, useRef } from "react";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { useSearchParams, useRouter } from "next/navigation";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  type PaymentListItem,
  PaymentRecordStatus,
} from "@interfaces/payment.interface";

export function useCardPayment(
  cuid: string,
  uid: string,
  // Built per charge so the return page knows which charge to confirm
  opts?: {
    cardCancelUrl?: (pytuid: string) => string;
    cardSuccessUrl?: (pytuid: string) => string;
  }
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
        opts?.cardSuccessUrl?.(pytuid) ??
        `${window.location.origin}/tenants/${cuid}/${uid}/payments/${pytuid}?payment_success=true`;
      // Back to a page that runs useCardReturnHandler, so the tenant is told nothing was charged
      const cancelUrl =
        opts?.cardCancelUrl?.(pytuid) ??
        `${window.location.origin}/tenants/${cuid}/${uid}/payments/${pytuid}?payment_cancelled=true`;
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

/** Query params a card checkout comes back with; stripped once handled. */
export const CARD_RETURN_PARAMS = [
  "reference",
  "trxref",
  "payment_success",
  "pytuid",
];

/**
 * A Paystack card checkout returns with `?reference=psk-…`. Confirming it records the payment
 * straight away instead of waiting for the webhook, and the card is saved on that first payment.
 * Stripe returns carry no reference and are still settled by the webhook.
 */
export function useConfirmCardReturn(cuid: string) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();
  const t = useTranslations("tenantPortal.payments.cardReturn");

  const { mutate } = useMutation({
    mutationFn: ({
      pytuid,
      reference,
    }: {
      pytuid: string;
      reference: string;
    }) => paymentService.confirmCardCheckout(cuid, pytuid, reference),
    onSuccess: async (result, { pytuid }) => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });

      if (result.data?.status !== PaymentRecordStatus.PAID) {
        openNotification("info", t("processingTitle"), t("processingMessage"));
        return;
      }

      // Only promise automatic payments when the card really was saved
      const method = await authService.getPaymentMethod(cuid).catch(() => null);
      const methodKey = PAYMENT_QUERY_KEYS.getTenantPaymentMethod(cuid);
      // A failed lookup must not overwrite the cached card with null; refetch instead
      if (method) queryClient.setQueryData(methodKey, method);
      else queryClient.invalidateQueries({ queryKey: methodKey });
      openNotification(
        "success",
        t("paidTitle"),
        method?.card?.hasCard ? t("paidCardSavedMessage") : t("paidMessage")
      );
    },
    onError: (error) => handleMutationError(error, t("failed")),
  });

  const confirmCardReturn = (pytuid: string, reference: string) =>
    mutate({ pytuid, reference });

  return { confirmCardReturn };
}

/**
 * Handles the redirect back from a card checkout once, on mount: a Paystack return carries a
 * `reference` and is confirmed right away (for `pytuid`, or the `?pytuid=` it came back with);
 * a Stripe return is settled by the webhook. `onReturn` refreshes the page's own data. The
 * return params are then stripped so a reload doesn't handle them again.
 */
export function useCardReturnHandler({
  returnPath,
  onReturn,
  pytuid,
  cuid,
}: {
  onReturn?: () => void;
  returnPath: string;
  pytuid?: string;
  cuid: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openNotification } = useNotification();
  const { confirmCardReturn } = useConfirmCardReturn(cuid);

  useEffect(() => {
    const reference = searchParams.get("reference");
    const returnedPytuid = pytuid ?? searchParams.get("pytuid");
    const succeeded = searchParams.get("payment_success") === "true";
    const cancelled = searchParams.get("payment_cancelled") === "true";
    if (!reference && !succeeded && !cancelled) return;

    if (reference && returnedPytuid) {
      confirmCardReturn(returnedPytuid, reference);
      onReturn?.();
    } else if (succeeded) {
      openNotification(
        "success",
        "Payment submitted",
        "Your payment is being processed. The status will update shortly."
      );
      onReturn?.();
    }
    if (cancelled) {
      openNotification(
        "info",
        "Payment cancelled",
        "You cancelled the payment. No charge was made."
      );
    }

    const clean = new URLSearchParams(searchParams.toString());
    [...CARD_RETURN_PARAMS, "payment_cancelled"].forEach((param) =>
      clean.delete(param)
    );
    const query = clean.toString();
    router.replace(`${returnPath}${query ? `?${query}` : ""}`, {
      scroll: false,
    });
    // Run once on mount — searchParams is stable on the initial render
  }, []);
}
