"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useAuth } from "@store/auth.store";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { EventTypes } from "@services/events";
import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { getApiErrorMessage } from "@utils/helpers";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useExternalLink } from "@hooks/useExternalLink";
import { useNotification } from "@hooks/useNotification";
import { PaymentRecord } from "@interfaces/payment.interface";
import { useCallback, useEffect, useState, use } from "react";
import { PaymentRecordStatus } from "@interfaces/payment.interface";
import { getCurrencyInfo, dollarsToCents } from "@utils/currencyMapper";
import { PaymentProofFormValues } from "@validations/payment.validations";
import { useCardReturnHandler, useCardPayment } from "@hooks/useCardPayment";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  isPaymentActionable,
  MAX_PAYMENT_RETRIES,
  isPaymentRetryable,
} from "@utils/paymentWindowUtils";

import { useTenantPaymentMethod } from "../../hooks/useTenantPaymentMethod";

interface TenantPaymentDetailLogicParams {
  params: Promise<{ cuid: string; uid: string; pytuid: string }>;
}

// A queued receipt is polled until it's ready; the worker's signal fetches it straight away
const RECEIPT_FAILED_ACTION = "document-failed";
const RECEIPT_POLL_INTERVAL_MS = 3_000;
const RECEIPT_POLL_ATTEMPTS = 20;

export function useTenantPaymentDetailLogic({
  params,
}: TenantPaymentDetailLogicParams) {
  const { cuid, uid, pytuid } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { openNotification } = useNotification();
  const [showConfirm, setShowConfirm] = useState(false);
  const [showProofForm, setShowProofForm] = useState(false);
  const tProof = useTranslations("tenantPortal.payments.proof");
  const tReceipt = useTranslations("tenantPortal.payments.receiptDownload");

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

  // One click: a ready receipt downloads at once. A queued one (only payments made before
  // receipts were pre-generated) shows a spinner and downloads by itself once it's ready.
  const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);
  const receiptKey = PAYMENT_QUERY_KEYS.getReceipt(cuid, pytuid);
  const receiptQuery = useQuery({
    queryKey: receiptKey,
    queryFn: () => paymentService.getReceipt(cuid, pytuid),
    enabled: isDownloadingReceipt,
    retry: false,
    gcTime: 0,
    refetchInterval: (query) =>
      query.state.data?.status === "ready" ? false : RECEIPT_POLL_INTERVAL_MS,
  });

  const stopWaitingForReceipt = () => {
    setIsDownloadingReceipt(false);
    queryClient.removeQueries({ queryKey: receiptKey });
  };

  const failReceiptDownload = (error?: unknown) => {
    stopWaitingForReceipt();
    openNotification(
      "error",
      tReceipt("failedTitle"),
      getApiErrorMessage(error, tReceipt("failedMessage"))
    );
  };

  useEffect(() => {
    if (!isDownloadingReceipt) return;
    if (receiptQuery.error) return failReceiptDownload(receiptQuery.error);
    const receipt = receiptQuery.data;
    if (receipt?.status === "ready") {
      stopWaitingForReceipt();
      // Signed with Content-Disposition: attachment, so the browser downloads it and the
      // page stays put — no new window, so popup blockers don't interfere
      window.location.href = receipt.url;
      return;
    }
    const attempts =
      queryClient.getQueryState(receiptKey)?.dataUpdateCount ?? 0;
    if (attempts >= RECEIPT_POLL_ATTEMPTS) failReceiptDownload();
    // Each poll updates dataUpdatedAt, even when the receipt is still queued
  }, [isDownloadingReceipt, receiptQuery.dataUpdatedAt, receiptQuery.error]);

  // Receipt / invoice PDFs are made in the background and announced with an `invoice`
  // resource-event (published as PAYMENT_UPDATED) — refetch this payment when it lands,
  // and finish a receipt download that is waiting on it.
  useEvent(
    EventTypes.PAYMENT_UPDATED,
    useCallback(
      (
        event: { resourceUId?: string; pytuid?: string; action?: string } | null
      ) => {
        const eventPytuid = event?.resourceUId ?? event?.pytuid;
        if (!eventPytuid || eventPytuid === pytuid) {
          queryClient.invalidateQueries({
            queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
          });
          if (eventPytuid === pytuid && isDownloadingReceipt) {
            if (event?.action === RECEIPT_FAILED_ACTION) failReceiptDownload();
            // A poll already in flight answers the signal; no second request
            else
              queryClient.invalidateQueries(
                { queryKey: receiptKey },
                { cancelRefetch: false }
              );
          }
        }
      },
      [queryClient, cuid, pytuid, isDownloadingReceipt]
    )
  );

  useCardReturnHandler({
    cuid,
    pytuid,
    returnPath: `/tenants/${cuid}/${uid}/payments/${pytuid}`,
    // Refetches now and again when the webhook settles the payment
    onReturn: () =>
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
      }),
  });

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

  const handleDownloadReceipt = () => {
    if (isPaidOnline) {
      setIsDownloadingReceipt(true);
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
        getApiErrorMessage(error, tProof("failedMessage"))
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

  const totalAmount = payment
    ? payment.baseAmount + (payment.tenantFee ?? 0)
    : 0;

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
  // How this bill is paid: from the lease, or for a unit owner's bill from their unit
  const billPaymentInfo = payment?.leaseInfo ?? payment?.ownerUnitInfo;
  const isOfflineLease =
    !!billPaymentInfo?.acceptedPaymentMethod &&
    billPaymentInfo.acceptedPaymentMethod !== "auto-debit";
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
      ? (billPaymentInfo?.paymentInstructions ?? undefined)
      : undefined,
    showProofForm,
    setShowProofForm,
    isSubmittingProof,
    handleSubmitProof,
    handleProofFileError,
    currencySymbol: getCurrencyInfo(payment?.currency ?? "USD").symbol,
  };
}
