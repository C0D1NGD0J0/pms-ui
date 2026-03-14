import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { PaymentRecord } from "@interfaces/payment.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

import { ENABLE_MOCK, MOCK_DATA } from "@test-data/mockData";

export const usePayment = (cuid: string, pytuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { data, isLoading, error } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
    queryFn: ENABLE_MOCK
      ? async () => MOCK_DATA.payments.detailRecord
      : async () => {
          const result = await paymentService.getPaymentByUid(cuid, pytuid);
          return result.data as PaymentRecord;
        },
    enabled: ENABLE_MOCK || (!!cuid && !!pytuid),
    throwOnError: false,
    meta: {
      onError: (err: unknown) => {
        console.error("[payments] detail query failed:", err);
        openNotification("error", "Failed to Load Payment", "Could not load payment details. Please try again.");
      }
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => paymentService.cancelPayment(cuid, pytuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid) });
      queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid) });
      queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid) });
      openNotification("success", "Payment Cancelled", "The payment has been cancelled successfully.");
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to cancel payment. Please try again.";
      openNotification("error", "Cancellation Failed", message);
    },
  });

  const refundMutation = useMutation({
    mutationFn: (data: { amount?: number; reason?: string }) =>
      paymentService.refundPayment(cuid, pytuid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid) });
      queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid) });
      queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid) });
      openNotification("success", "Refund Processed", "The refund has been processed successfully.");
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to process refund. Please try again.";
      openNotification("error", "Refund Failed", message);
    },
  });

  return {
    payment: data ?? null,
    isLoading,
    error,
    cancelPayment: cancelMutation.mutateAsync,
    isCancelling: cancelMutation.isPending,
    refundPayment: refundMutation.mutateAsync,
    isRefunding: refundMutation.isPending,
  };
};
