"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useAuth } from "@store/auth.store";
import { useEffect, useState, use } from "react";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useCardPayment } from "@hooks/useCardPayment";
import { useExternalLink } from "@hooks/useExternalLink";
import { useNotification } from "@hooks/useNotification";
import { useSearchParams, useRouter } from "next/navigation";
import { PaymentRecord } from "@interfaces/payment.interface";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { PaymentRecordStatus } from "@interfaces/payment.interface";
import {
  isPaymentActionable,
  MAX_PAYMENT_RETRIES,
  isPaymentRetryable,
} from "@utils/paymentWindowUtils";

import { useTenantPaymentMethod } from "../../hooks/useTenantPaymentMethod";

interface TenantPaymentDetailLogicParams {
  params: Promise<{ cuid: string; uid: string; pytuid: string }>;
}

export function useTenantPaymentDetailLogic({
  params,
}: TenantPaymentDetailLogicParams) {
  const { cuid, uid, pytuid } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { openNotification } = useNotification();
  const [showConfirm, setShowConfirm] = useState(false);

  const onlinePaymentsEnabled =
    user?.client?.tenantFeatures?.onlinePayments ?? true;
  const pmName = user?.client?.clientDisplayName;

  const { data: payment, isLoading } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
    queryFn: async () => {
      const result = await paymentService.getPaymentByUid(cuid, pytuid);
      return result.data as PaymentRecord;
    },
    enabled: !!cuid && !!pytuid,
    throwOnError: false,
  });

  // Handle Stripe redirect-back params. Show feedback immediately; the webhook
  // will update the payment status asynchronously via SSE + cache invalidation.
  useEffect(() => {
    const paymentSuccess = searchParams.get("payment_success");
    const paymentCancelled = searchParams.get("payment_cancelled");

    if (paymentSuccess === "true") {
      openNotification(
        "success",
        "Payment submitted",
        "Your payment is being processed. The status will update shortly."
      );
      // Pre-emptively invalidate so the page refetches when the webhook fires.
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
      });
      // Strip the param from the URL so a refresh doesn't re-trigger the toast.
      const clean = new URLSearchParams(searchParams.toString());
      clean.delete("payment_success");
      const qs = clean.toString();
      router.replace(
        `/tenants/${cuid}/${uid}/payments/${pytuid}${qs ? `?${qs}` : ""}`,
        { scroll: false }
      );
    }

    if (paymentCancelled === "true") {
      openNotification(
        "info",
        "Payment cancelled",
        "You cancelled the payment. No charge was made."
      );
      const clean = new URLSearchParams(searchParams.toString());
      clean.delete("payment_cancelled");
      const qs = clean.toString();
      router.replace(
        `/tenants/${cuid}/${uid}/payments/${pytuid}${qs ? `?${qs}` : ""}`,
        { scroll: false }
      );
    }
    // Run once on mount — searchParams is stable on the initial render.
  }, []);

  const { paymentMethod, isLoading: isLoadingMethod } =
    useTenantPaymentMethod(cuid);

  const {
    isRedirecting,
    isPaying,
    handleConfirmPay: cardHandleConfirmPay,
    handlePayWithCard,
    setConfirmPayment,
  } = useCardPayment(cuid, uid);

  const { openExternal, ExternalLinkModal } = useExternalLink();

  const handleBack = () => router.push(`/tenants/${cuid}/${uid}/payments`);

  // Receipt URL is set by Stripe webhook (online payments) or by the background
  // PDF worker after a manual entry is recorded. Just open whatever URL is available.
  const handleDownloadReceipt = () => {
    const url = payment?.receipt?.url || payment?.invoiceDocument?.url;
    if (url) openExternal(url);
  };

  const handlePay = () => setShowConfirm(true);

  const handleConfirmPay = () => {
    if (!payment) return;
    setConfirmPayment({ pytuid } as any);
    cardHandleConfirmPay();
    setShowConfirm(false);
  };

  const handlePayWithCardForThis = () => handlePayWithCard(pytuid);

  const totalAmount = payment?.baseAmount ?? 0;

  const canPay =
    !!payment &&
    onlinePaymentsEnabled &&
    isPaymentActionable(payment as any, 5) &&
    payment.paymentType !== "late_fee";

  const canRetry = !!payment && isPaymentRetryable(payment as any);

  // Button enabled only once the receipt URL is on the record
  const canDownloadReceipt = !!(
    payment?.receipt?.url || payment?.invoiceDocument?.url
  );

  const isMaxedOut =
    !!payment &&
    payment.status === PaymentRecordStatus.FAILED &&
    (payment.failure?.retryCount ?? 0) >= MAX_PAYMENT_RETRIES;

  useTour(TourId.TENANT_PAYMENT_DETAIL, { waitForSelector: ".page-header" });

  return {
    cuid,
    uid,
    pytuid,
    payment,
    isLoading,
    isPaying,
    isLoadingMethod,
    paymentMethod,
    onlinePaymentsEnabled,
    pmName,
    totalAmount,
    canPay,
    canRetry,
    canDownloadReceipt,
    isMaxedOut,
    showConfirm,
    setShowConfirm,
    isRedirecting,
    handleBack,
    handleDownloadReceipt,
    handlePay,
    handleConfirmPay,
    handlePayWithCard: handlePayWithCardForThis,
    ExternalLinkModal,
  };
}
