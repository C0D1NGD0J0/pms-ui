"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useAuth } from "@store/auth.store";
import { useTranslations } from "next-intl";
import { EventTypes } from "@services/events";
import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useExternalLink } from "@hooks/useExternalLink";
import { useNotification } from "@hooks/useNotification";
import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, use } from "react";
import { PaymentRecord } from "@interfaces/payment.interface";
import { PaymentRecordStatus } from "@interfaces/payment.interface";
import { getCurrencyInfo, dollarsToCents } from "@utils/currencyMapper";
import { PaymentProofFormValues } from "@validations/payment.validations";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  useConfirmCardReturn,
  CARD_RETURN_PARAMS,
  useCardPayment,
} from "@hooks/useCardPayment";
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
  const [showProofForm, setShowProofForm] = useState(false);
  const tProof = useTranslations("tenantPortal.payments.proof");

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
    refetchOnMount: true,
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

  const { confirmCardReturn } = useConfirmCardReturn(cuid);

  // Handle the card checkout's redirect-back params. A Paystack return carries a
  // `reference` and is confirmed right away; a Stripe return is settled by the webhook.
  useEffect(() => {
    const paymentSuccess = searchParams.get("payment_success");
    const paymentCancelled = searchParams.get("payment_cancelled");
    const reference = searchParams.get("reference");

    if (reference) {
      confirmCardReturn(pytuid, reference);
      const clean = new URLSearchParams(searchParams.toString());
      CARD_RETURN_PARAMS.forEach((param) => clean.delete(param));
      const qs = clean.toString();
      router.replace(
        `/tenants/${cuid}/${uid}/payments/${pytuid}${qs ? `?${qs}` : ""}`,
        { scroll: false }
      );
    } else if (paymentSuccess === "true") {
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

  // Paid online charges download our PDF receipt (with line items) from the API;
  // Stripe's own receipt is linked separately. Manual entries open the uploaded
  // receipt or the PDF generated by the background worker.
  const isPaidOnline =
    payment?.status === PaymentRecordStatus.PAID && !payment?.isManualEntry;

  const { mutate: downloadPdfReceipt, isPending: isDownloadingReceipt } =
    useMutation({
      mutationFn: () => paymentService.downloadReceipt(cuid, pytuid),
      onSuccess: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `receipt-${pytuid}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      },
      onError: (error: any) => {
        openNotification(
          "error",
          "Download failed",
          error?.response?.data?.message ||
            error?.message ||
            "Could not download the receipt."
        );
      },
    });

  const handleDownloadReceipt = () => {
    if (isPaidOnline) {
      downloadPdfReceipt();
      return;
    }
    const url = payment?.receipt?.url || payment?.invoiceDocument?.url;
    if (url) openExternal(url);
  };

  // Proof of an offline payment: the receipt + details go to the landlord's review queue
  const { mutate: submitProof, isPending: isSubmittingProof } = useMutation({
    mutationFn: ({
      values,
      receipt,
    }: {
      values: PaymentProofFormValues;
      receipt: File;
    }) => {
      const formData = new FormData();
      formData.append("receipt.file", receipt);
      formData.append("amount", dollarsToCents(values.amount).toString());
      formData.append("paidAt", new Date(values.paidAt).toISOString());
      formData.append("bankName", values.bankName.trim());
      formData.append("senderName", values.senderName.trim());
      formData.append("reference", values.reference.trim());
      return paymentService.submitPaymentProof(cuid, pytuid, formData);
    },
    onSuccess: () => {
      setShowProofForm(false);
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
      });
      openNotification("success", tProof("sentTitle"), tProof("sentMessage"));
    },
    onError: (error: any) => {
      openNotification(
        "error",
        tProof("failedTitle"),
        error?.response?.data?.message ||
          error?.message ||
          tProof("failedMessage")
      );
    },
  });

  const handleSubmitProof = (values: PaymentProofFormValues, receipt: File) =>
    submitProof({ values, receipt });

  const handleProofFileError = (message: string) =>
    openNotification("error", tProof("failedTitle"), message);

  const handlePay = () => setShowConfirm(true);

  const handleConfirmPay = () => {
    if (!payment) return;
    setConfirmPayment({ pytuid } as any);
    cardHandleConfirmPay();
    setShowConfirm(false);
  };

  const handlePayWithCardForThis = () => handlePayWithCard(pytuid);

  const totalAmount = payment?.baseAmount ?? 0;

  const isOpenCharge =
    !!payment &&
    [
      PaymentRecordStatus.PENDING,
      PaymentRecordStatus.OVERDUE,
      PaymentRecordStatus.FAILED,
    ].includes(payment.status);
  // Proof waits in the landlord's review queue; the charge stays owed until it's approved
  const isAwaitingConfirmation =
    isOpenCharge && !!payment?.managerReviewRequired && !!payment?.tenantProof;
  // The landlord's reason when they didn't accept the last proof
  const proofRejectionReason =
    isOpenCharge && !payment?.managerReviewRequired && payment?.tenantProof
      ? payment?.managerReview?.notes
      : undefined;
  const isOfflineLease =
    !!payment?.leaseInfo?.acceptedPaymentMethod &&
    payment.leaseInfo.acceptedPaymentMethod !== "auto-debit";
  const canSendProof =
    isOpenCharge && isOfflineLease && !isAwaitingConfirmation;

  const canPay =
    !!payment &&
    onlinePaymentsEnabled &&
    !isAwaitingConfirmation &&
    isPaymentActionable(payment as any, 5) &&
    payment.paymentType !== "late_fee";

  const canRetry = !!payment && isPaymentRetryable(payment as any);

  // Online: available once paid. Manual: once the receipt URL is on the record.
  const canDownloadReceipt =
    isPaidOnline || !!(payment?.receipt?.url || payment?.invoiceDocument?.url);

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
    isDownloadingReceipt,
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
    canSendProof,
    isAwaitingConfirmation,
    proofRejectionReason,
    paymentInstructions: isOfflineLease
      ? payment?.leaseInfo?.paymentInstructions
      : undefined,
    showProofForm,
    setShowProofForm,
    isSubmittingProof,
    handleSubmitProof,
    handleProofFileError,
    currencySymbol: getCurrencyInfo(payment?.currency ?? "USD").symbol,
  };
}
