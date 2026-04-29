"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { PaymentRecord } from "@interfaces/payment.interface";
import {
  isPaymentActionable,
  isPaymentRetryable,
  MAX_PAYMENT_RETRIES,
} from "@utils/paymentWindowUtils";
import { PaymentRecordStatus } from "@interfaces/payment.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

import { useTenantPaymentMethod } from "../../hooks/useTenantPaymentMethod";

interface TenantPaymentDetailLogicParams {
  params: Promise<{ cuid: string; uid: string; pytuid: string }>;
}

export function useTenantPaymentDetailLogic({
  params,
}: TenantPaymentDetailLogicParams) {
  const { cuid, uid, pytuid } = use(params);
  const router = useRouter();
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

  const { paymentMethod, isLoading: isLoadingMethod } =
    useTenantPaymentMethod(cuid);

  const { mutate: payCharge, isPending: isPaying } = useMutation({
    mutationFn: () => paymentService.payCharge(cuid, pytuid),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
        }),
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
        }),
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
        }),
      ]);
      setShowConfirm(false);
      openNotification(
        "success",
        "Payment submitted",
        "Your payment has been submitted for processing."
      );
    },
    onError: (error: any) => {
      setShowConfirm(false);
      openNotification(
        "error",
        "Payment failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to process payment. Please try again."
      );
    },
  });

  const handleBack = () => router.push(`/tenants/${cuid}/${uid}/payments`);

  // Receipt URL is set by Stripe webhook (online payments) or by the background
  // PDF worker after a manual entry is recorded. Just open whatever URL is available.
  const handleDownloadReceipt = () => {
    const url = payment?.receipt?.url || payment?.invoiceDocument?.url;
    if (url) window.open(url, "_blank");
  };

  const handlePay = () => setShowConfirm(true);
  const handleConfirmPay = () => payCharge();

  const totalAmount = payment
    ? payment.baseAmount + payment.processingFee
    : 0;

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
    handleBack,
    handleDownloadReceipt,
    handlePay,
    handleConfirmPay,
  };
}
