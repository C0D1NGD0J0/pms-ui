import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { EventTypes } from "@services/events";
import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { getApiErrorMessage } from "@utils/helpers";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { isVendorPayoutReversalRequiredError } from "@utils/paymentHelpers";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  RefundPaymentRequest,
  PaymentRecord,
} from "@interfaces/payment.interface";

export const usePayment = (cuid: string, pytuid: string) => {
  const queryClient = useQueryClient();
  const t = useTranslations("payments");
  const { openNotification } = useNotification();

  const { data, isLoading, error } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
    queryFn: async () => {
      const result = await paymentService.getPaymentByUid(cuid, pytuid);
      return result.data as PaymentRecord;
    },
    enabled: !!cuid && !!pytuid,
    throwOnError: false,
    refetchOnMount: true,
    meta: {
      onError: (err: unknown) => {
        console.error("[payments] detail query failed:", err);
        openNotification(
          "error",
          "Failed to Load Payment",
          "Could not load payment details. Please try again."
        );
      },
    },
  });

  // The invoice PDF is generated in the background and announced with an `invoice`
  // resource-event (published as PAYMENT_UPDATED) — refetch this payment when it lands.
  useEvent(
    EventTypes.PAYMENT_UPDATED,
    useCallback(
      (event: { resourceUId?: string; pytuid?: string } | null) => {
        const eventPytuid = event?.resourceUId ?? event?.pytuid;
        if (!eventPytuid || eventPytuid === pytuid) {
          queryClient.invalidateQueries({
            queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
          });
        }
      },
      [queryClient, cuid, pytuid]
    )
  );

  const cancelMutation = useMutation({
    mutationFn: (reason?: string) =>
      paymentService.cancelPayment(cuid, pytuid, reason),
  });

  // A reason is only sent (and required by the API) when voiding a manual PAID record
  const cancelPaymentAndInvalidate = async (reason?: string) => {
    try {
      await cancelMutation.mutateAsync(reason);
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
      openNotification(
        "success",
        reason
          ? t("notifications.paymentVoidedTitle")
          : t("notifications.paymentCancelledTitle"),
        reason
          ? t("notifications.paymentVoidedMessage")
          : t("notifications.paymentCancelledMessage")
      );
    } catch (error: any) {
      openNotification(
        "error",
        "Cancellation Failed",
        getApiErrorMessage(error, "Failed to cancel payment. Please try again.")
      );
      throw error;
    }
  };

  const refundMutation = useMutation({
    mutationFn: (data: RefundPaymentRequest) =>
      paymentService.refundPayment(cuid, pytuid, data),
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
      openNotification(
        "success",
        "Refund Processed",
        "The refund has been processed successfully."
      );
    },
    onError: (error: any) => {
      // Invalidate in case the refund partially succeeded on the Stripe side
      // before the error was returned — keeps the UI in sync with reality.
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
      });
      // The detail page asks the PM to confirm reversing the vendor payout instead
      if (isVendorPayoutReversalRequiredError(error)) return;
      openNotification(
        "error",
        "Refund Failed",
        getApiErrorMessage(error, "Failed to process refund. Please try again.")
      );
    },
  });

  const payVendorMutation = useMutation({
    mutationFn: (mruid: string) => paymentService.payVendor(cuid, mruid),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
        }),
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
        }),
      ]);
      // Bank transfers (Nigerian accounts) show as paid once the bank confirms them
      const isTransferSent = result?.data?.status === "processing";
      openNotification(
        "success",
        isTransferSent
          ? t("notifications.vendorTransferSentTitle")
          : t("notifications.vendorPaidTitle"),
        result?.message ?? t("notifications.vendorPaidMessage")
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        t("notifications.vendorPayoutFailedTitle"),
        getApiErrorMessage(error, t("notifications.vendorPayoutFailedMessage"))
      );
    },
  });

  const releaseDepositMutation = useMutation({
    mutationFn: (data: { reason?: string; isManualRelease?: boolean }) =>
      paymentService.releaseDeposit(cuid, pytuid, data),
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
      openNotification(
        "success",
        "Deposit Released",
        "The deposit refund has been released and will be processed shortly."
      );
    },
    onError: (error: any) => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
      });
      openNotification(
        "error",
        "Release Failed",
        getApiErrorMessage(
          error,
          "Failed to release deposit. Please try again."
        )
      );
    },
  });

  const reviewPaymentMutation = useMutation({
    mutationFn: (data: { notes?: string; decision?: "approve" | "reject" }) =>
      paymentService.reviewPayment(cuid, pytuid, data),
    onSuccess: async (_result, data) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
        }),
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
        }),
      ]);
      if (data.decision === "reject") {
        openNotification(
          "success",
          t("detail.proof.rejectedTitle"),
          t("detail.proof.rejectedMessage")
        );
        return;
      }
      openNotification(
        "success",
        "Payment Confirmed",
        "The payment has been reviewed and confirmed."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Review Failed",
        getApiErrorMessage(
          error,
          "Failed to confirm payment. Please try again."
        )
      );
    },
  });

  return {
    payment: data ?? null,
    isLoading,
    error,
    cancelPayment: cancelPaymentAndInvalidate,
    isCancelling: cancelMutation.isPending,
    refundPayment: refundMutation.mutateAsync,
    isRefunding: refundMutation.isPending,
    payVendor: payVendorMutation.mutateAsync,
    isPayingVendor: payVendorMutation.isPending,
    releaseDeposit: releaseDepositMutation.mutateAsync,
    isReleasingDeposit: releaseDepositMutation.isPending,
    reviewPayment: reviewPaymentMutation.mutateAsync,
    isReviewing: reviewPaymentMutation.isPending,
  };
};
