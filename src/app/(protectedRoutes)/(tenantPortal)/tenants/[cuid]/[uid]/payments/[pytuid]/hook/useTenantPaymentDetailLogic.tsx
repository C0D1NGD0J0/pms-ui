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
import { PaymentRecord } from "@interfaces/payment.interface";
import { PaymentRecordStatus } from "@interfaces/payment.interface";
import { getCurrencyInfo, dollarsToCents } from "@utils/currencyMapper";
import { PaymentProofFormValues } from "@validations/payment.validations";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  useLayoutEffect,
  useCallback,
  useEffect,
  useState,
  useRef,
  use,
} from "react";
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

// Receipt download wait: listen for the worker's signal first, then poll as a fallback
const RECEIPT_FAILED_ACTION = "document-failed";
const RECEIPT_SIGNAL_WAIT_MS = 30_000;
const RECEIPT_POLL_INTERVAL_MS = 3_000;
const RECEIPT_POLL_ATTEMPTS = 10;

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

  // Set further down once the receipt helpers exist; the event handler calls the latest one
  const onReceiptSignal = useRef<(action?: string) => void>(() => undefined);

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
          if (eventPytuid === pytuid) onReceiptSignal.current(event?.action);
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

  // One click: a ready receipt downloads at once. A queued one (only payments made before
  // receipts were pre-generated) shows a spinner and downloads by itself when the worker's
  // signal arrives; if no signal comes, poll a few times before giving up.
  const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);
  const waitingForReceipt = useRef(false);
  // A poll and the worker's signal can land together — only one request at a time
  const isRequestingReceipt = useRef(false);
  const receiptTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const stopWaitingForReceipt = () => {
    waitingForReceipt.current = false;
    receiptTimers.current.forEach(clearTimeout);
    receiptTimers.current = [];
    setIsDownloadingReceipt(false);
  };

  const failReceiptDownload = (error?: any) => {
    stopWaitingForReceipt();
    openNotification(
      "error",
      tReceipt("failedTitle"),
      error?.response?.data?.message ||
        error?.message ||
        tReceipt("failedMessage")
    );
  };

  const requestReceipt = async () => {
    if (isRequestingReceipt.current) return;
    isRequestingReceipt.current = true;
    try {
      const result = await paymentService.getReceipt(cuid, pytuid);
      if (result.status === "ready") {
        stopWaitingForReceipt();
        // Signed with Content-Disposition: attachment, so the browser downloads it and the
        // page stays put — no new window, so popup blockers don't interfere
        window.location.href = result.url;
        return;
      }
      if (!waitingForReceipt.current) {
        waitingForReceipt.current = true;
        receiptTimers.current = [
          ...Array.from({ length: RECEIPT_POLL_ATTEMPTS }, (_, i) =>
            setTimeout(
              () => waitingForReceipt.current && void requestReceipt(),
              RECEIPT_SIGNAL_WAIT_MS + i * RECEIPT_POLL_INTERVAL_MS
            )
          ),
          setTimeout(
            () => waitingForReceipt.current && failReceiptDownload(),
            RECEIPT_SIGNAL_WAIT_MS +
              RECEIPT_POLL_ATTEMPTS * RECEIPT_POLL_INTERVAL_MS
          ),
        ];
      }
    } catch (error) {
      failReceiptDownload(error);
    } finally {
      isRequestingReceipt.current = false;
    }
  };

  // Updated after commit, not during render, so a discarded render can't leave a stale handler
  useLayoutEffect(() => {
    onReceiptSignal.current = (action?: string) => {
      if (!waitingForReceipt.current) return;
      if (action === RECEIPT_FAILED_ACTION) failReceiptDownload();
      else void requestReceipt();
    };
  });

  // Clear pending timers if the tenant leaves the page while waiting
  useEffect(() => () => receiptTimers.current.forEach(clearTimeout), []);

  const handleDownloadReceipt = () => {
    if (isPaidOnline) {
      if (isDownloadingReceipt) return;
      setIsDownloadingReceipt(true);
      void requestReceipt();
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
