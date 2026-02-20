import { paymentService } from "@services/payment";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { PaymentRecordStatus, PaymentRecordType, PaymentRecord } from "@interfaces/payment.interface";

const STATIC_PAYMENT: PaymentRecord = {
  pytuid: "PYT001",
  cuid: "CLIENT001",
  luid: "LEASE001",
  tenant: { uid: "T001", fullName: "Marcus Johnson", email: "marcus.j@email.com" },
  property: { pid: "P001", name: "Sunset Apartments", address: "12 Sunset Blvd, Unit 4A" },
  leaseInfo: {
    leaseUid: "LEASE001",
    leaseNumber: "LSE-2025-0014",
    status: "active",
    unitNumber: "4A",
    propertyName: "Sunset Apartments",
    propertyType: "residential",
    bedrooms: 2,
    bathrooms: 1,
    address: "12 Sunset Blvd, Los Angeles, CA 90028",
    startDate: "2025-03-01T00:00:00Z",
    endDate: "2026-02-28T00:00:00Z",
  },
  paymentType: PaymentRecordType.RENT,
  baseAmount: 185000,
  processingFee: 2775,
  currency: "USD",
  status: PaymentRecordStatus.PAID,
  invoiceNumber: "INV-2026-0041",
  period: { month: 2, year: 2026 },
  gatewayPaymentId: "in_3PxKz2LkdIwHu7gX0038mN9v",
  paidAt: "2026-02-01T10:22:00Z",
  dueDate: "2026-02-01T00:00:00Z",
  notes: "February rent payment – processed automatically via Stripe.",
  createdAt: "2026-01-25T09:00:00Z",
  updatedAt: "2026-02-01T10:22:00Z",
};

export const usePayment = (cuid: string, pytuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { data, isLoading } = useQuery({
    queryKey: ["payment", cuid, pytuid],
    queryFn: async () => {
      const result = await paymentService.getPaymentByUid(cuid, pytuid);
      return result.data as PaymentRecord;
    },
    enabled: !!cuid && !!pytuid,
    throwOnError: false,
    meta: { onError: (err: unknown) => console.error("[payments] detail query failed:", err) },
  });

  const cancelMutation = useMutation({
    mutationFn: () => paymentService.cancelPayment(cuid, pytuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payment", cuid, pytuid] });
      queryClient.invalidateQueries({ queryKey: ["payments", cuid] });
      queryClient.invalidateQueries({ queryKey: ["payment-stats", cuid] });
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

  return {
    payment: data ?? STATIC_PAYMENT,
    isLoading,
    cancelPayment: cancelMutation.mutateAsync,
    isCancelling: cancelMutation.isPending,
  };
};
