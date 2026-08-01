import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { PaymentRecord } from "@interfaces/payment.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

export const usePayment = (cuid: string, pytuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { data, isLoading, error } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
    queryFn: async () => {
      const result = await paymentService.getPaymentByUid(cuid, pytuid);
      return result.data as PaymentRecord;
    },
    enabled: !!cuid && !!pytuid,
    throwOnError: false,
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

  const cancelMutation = useMutation({
    mutationFn: () => paymentService.cancelPayment(cuid, pytuid),
  });

  const cancelPaymentAndInvalidate = async () => {
    try {
      await cancelMutation.mutateAsync();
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
        "Payment Cancelled",
        "The payment has been cancelled successfully."
      );
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to cancel payment. Please try again.";
      openNotification("error", "Cancellation Failed", message);
      throw error;
    }
  };

  const refundMutation = useMutation({
    mutationFn: (data: { amount?: number; reason?: string }) =>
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
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to process refund. Please try again.";
      openNotification("error", "Refund Failed", message);
    },
  });

  const payVendorMutation = useMutation({
    mutationFn: (mruid: string) => paymentService.payVendor(cuid, mruid),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
        }),
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
        }),
      ]);
      openNotification(
        "success",
        "Vendor Paid",
        "The vendor payout has been initiated successfully."
      );
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to pay vendor. Please try again.";
      openNotification("error", "Vendor Payout Failed", message);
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
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to release deposit. Please try again.";
      openNotification("error", "Release Failed", message);
    },
  });

  const reviewPaymentMutation = useMutation({
    mutationFn: (data: { notes?: string }) =>
      paymentService.reviewPayment(cuid, pytuid, data),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
        }),
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
        }),
      ]);
      openNotification(
        "success",
        "Payment Confirmed",
        "The payment has been reviewed and confirmed."
      );
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to confirm payment. Please try again.";
      openNotification("error", "Review Failed", message);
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
