"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { dollarsToCents } from "@utils/currencyMapper";
import { useExternalLink } from "@hooks/useExternalLink";
import { useNotification } from "@hooks/useNotification";
import { useFeatureAccess } from "@hooks/useFeatureAccess";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  RefundPaymentRequest,
  PaymentRecordStatus,
  PaymentRecordType,
} from "@interfaces/payment.interface";
import {
  isVendorPayoutReversalRequiredError,
  isVoidableManualPayment,
  isPartiallyRefunded,
  getRefundedAmount,
} from "@utils/paymentHelpers";

import { usePayment } from "../../hooks";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const getStatusVariant = (status: PaymentRecordStatus): string => {
  switch (status) {
    case PaymentRecordStatus.PAID:
      return "success";
    case PaymentRecordStatus.PENDING:
      return "warning";
    case PaymentRecordStatus.OVERDUE:
      return "danger";
    case PaymentRecordStatus.FAILED:
      return "danger";
    case PaymentRecordStatus.CANCELLED:
      return "muted";
    case PaymentRecordStatus.REFUNDED:
      return "info";
    case PaymentRecordStatus.PENDING_REFUND:
      return "warning";
    default:
      return "muted";
  }
};

export const formatPaymentType = (type: PaymentRecordType): string => {
  switch (type) {
    case PaymentRecordType.RENT:
      return "Rent";
    case PaymentRecordType.MAINTENANCE:
      return "Maintenance";
    case PaymentRecordType.LATE_FEE:
      return "Late Fee";
    default:
      return type;
  }
};

export { MONTH_NAMES };

interface PaymentDetailLogicParams {
  params: Promise<{ cuid: string; pytuid: string }>;
}

export function usePaymentDetailLogic({ params }: PaymentDetailLogicParams) {
  const { cuid, pytuid } = React.use(params);
  const router = useRouter();
  const t = useTranslations("payments");
  const permission = useUnifiedPermissions();
  const { openNotification } = useNotification();
  const { openExternal, ExternalLinkModal } = useExternalLink();
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  // Refund held back by the API because the vendor was already paid — awaiting PM confirmation
  const [refundAwaitingVendorReversal, setRefundAwaitingVendorReversal] =
    useState<RefundPaymentRequest | null>(null);

  const [showPayVendorModal, setShowPayVendorModal] = useState(false);
  const [showReleaseForm, setShowReleaseForm] = useState(false);
  const [releaseReason, setReleaseReason] = useState("");
  const [isManualRelease, setIsManualRelease] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewNotes, setReviewNotes] = useState("");

  const {
    payment,
    isLoading,
    cancelPayment,
    isCancelling,
    refundPayment,
    isRefunding,
    payVendor,
    isPayingVendor,
    releaseDeposit,
    isReleasingDeposit,
    reviewPayment,
    isReviewing,
  } = usePayment(cuid, pytuid);

  const handleBack = () => {
    router.push(`/payments/${cuid}`);
  };

  const isVoidingManualPayment = !!payment && isVoidableManualPayment(payment);

  const handleCancelPayment = async () => {
    const reason = cancelReason.trim();
    if (isVoidingManualPayment && !reason) {
      openNotification(
        "error",
        t("notifications.voidReasonRequiredTitle"),
        t("notifications.voidReasonRequiredMessage")
      );
      return;
    }
    try {
      await cancelPayment(isVoidingManualPayment ? reason : undefined);
      setShowCancelConfirm(false);
      setCancelReason("");
      router.push(`/payments/${cuid}`);
    } catch {
      // error handled by mutation
    }
  };

  const alreadyRefundedAmount = payment ? getRefundedAmount(payment) : 0;
  const refundableAmount = payment
    ? Math.max(payment.baseAmount - alreadyRefundedAmount, 0)
    : 0;

  const resetRefundForm = () => {
    setShowRefundForm(false);
    setRefundAmount("");
    setRefundReason("");
    setRefundAwaitingVendorReversal(null);
  };

  const submitRefund = async (data: RefundPaymentRequest) => {
    try {
      await refundPayment(data);
      resetRefundForm();
    } catch (error) {
      if (isVendorPayoutReversalRequiredError(error)) {
        setRefundAwaitingVendorReversal(data);
      }
      // other errors handled by mutation
    }
  };

  const handleRefundPayment = async () => {
    const data: RefundPaymentRequest = {};

    if (refundAmount) {
      const amountNumber = parseFloat(refundAmount);
      const amountInCents = dollarsToCents(amountNumber);
      const isValidNumber = Number.isFinite(amountNumber) && amountNumber > 0;

      if (!isValidNumber || amountInCents > refundableAmount) {
        openNotification(
          "error",
          t("notifications.invalidRefundAmountTitle"),
          t("notifications.invalidRefundAmountMessage")
        );
        return;
      }

      data.amount = amountInCents;
    }
    if (refundReason.trim()) data.reason = refundReason.trim();
    await submitRefund(data);
  };

  const handleConfirmVendorReversal = async () => {
    if (!refundAwaitingVendorReversal) return;
    await submitRefund({
      ...refundAwaitingVendorReversal,
      reverseVendorTransfer: true,
    });
  };

  const handleCancelVendorReversal = () =>
    setRefundAwaitingVendorReversal(null);

  // Receipt URL is set by Stripe webhook (online payments) or by the background
  // PDF worker after a manual entry is recorded. Just open whatever URL is available.
  const handleDownloadReceipt = () => {
    const url = payment?.receipt?.url || payment?.invoiceDocument?.url;
    if (url) openExternal(url);
  };

  const breadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Payments", href: `/payments/${cuid}` },
    { title: payment?.invoiceNumber || "Payment Detail" },
  ];

  const canCancel =
    payment &&
    ((permission.canUpdatePayment() &&
      (payment.status === PaymentRecordStatus.PENDING ||
        payment.status === PaymentRecordStatus.OVERDUE ||
        payment.status === PaymentRecordStatus.FAILED)) ||
      (isVoidingManualPayment && permission.canManagePayment()));

  const canRefund =
    payment &&
    permission.canUpdatePayment() &&
    payment.status === PaymentRecordStatus.PAID &&
    !!payment.gatewayChargeId &&
    refundableAmount > 0;

  // Button enabled only once the receipt URL is on the record
  const canDownloadReceipt = !!(
    payment?.receipt?.url || payment?.invoiceDocument?.url
  );

  const vendorAccess = useFeatureAccess("vendorManagement");
  const isPayVendorLocked = vendorAccess.locked;
  const canPayVendor =
    !!payment &&
    vendorAccess.visible &&
    permission.canUpdatePayment() &&
    payment.paymentType === PaymentRecordType.MAINTENANCE &&
    payment.status === PaymentRecordStatus.PAID &&
    !!payment.maintenanceRequestUid &&
    !["paid", "processing"].includes(payment.vendorPayout?.status ?? "");

  const canReleaseDeposit =
    !!payment &&
    permission.canManagePayment() &&
    payment.status === PaymentRecordStatus.PENDING_REFUND;

  const canReview =
    !!payment &&
    permission.canManagePayment() &&
    !!payment.managerReviewRequired;

  const handleOpenPayVendor = () => {
    if (isPayVendorLocked) {
      vendorAccess.promptUpgrade();
      return;
    }
    setShowPayVendorModal(true);
  };

  const handlePayVendor = async () => {
    if (!payment?.maintenanceRequestUid) return;
    try {
      await payVendor(payment.maintenanceRequestUid);
      setShowPayVendorModal(false);
    } catch {
      // error handled by mutation
    }
  };

  const handleReleaseDeposit = async () => {
    try {
      await releaseDeposit({
        reason: releaseReason.trim() || undefined,
        isManualRelease,
      });
      setShowReleaseForm(false);
      setReleaseReason("");
      setIsManualRelease(false);
    } catch {
      // error handled by mutation
    }
  };

  // A tenant's proof of an offline payment waits on an open charge; a staff entry is already paid
  const isTenantProofReview =
    !!payment?.managerReviewRequired &&
    !!payment?.tenantProof &&
    payment.status !== PaymentRecordStatus.PAID;

  const handleReviewPayment = async (
    decision: "approve" | "reject" = "approve"
  ) => {
    try {
      await reviewPayment({ notes: reviewNotes.trim() || undefined, decision });
      setShowReviewForm(false);
      setReviewNotes("");
    } catch {
      // error handled by mutation
    }
  };

  const totalAmount = payment
    ? payment.baseAmount + (payment.tenantFee ?? 0)
    : 0;

  return {
    cuid,
    payment,
    isLoading,
    permission,
    isCancelling,
    isRefunding,
    showCancelConfirm,
    showRefundForm,
    refundAmount,
    refundReason,
    breadcrumbItems,
    canCancel,
    canRefund,
    canDownloadReceipt,
    totalAmount,
    handleBack,
    handleCancelPayment,
    handleRefundPayment,
    handleDownloadReceipt,
    setShowCancelConfirm,
    setShowRefundForm,
    setRefundAmount,
    setRefundReason,
    cancelReason,
    setCancelReason,
    isVoidingManualPayment,
    alreadyRefundedAmount,
    refundableAmount,
    isPartiallyRefunded: payment
      ? isPartiallyRefunded(payment.status, alreadyRefundedAmount)
      : false,
    vendorReversalRequired: !!refundAwaitingVendorReversal,
    handleConfirmVendorReversal,
    handleCancelVendorReversal,
    resetRefundForm,
    canPayVendor,
    isPayVendorLocked,
    handleOpenPayVendor,
    isPayingVendor,
    showPayVendorModal,
    setShowPayVendorModal,
    handlePayVendor,
    ExternalLinkModal,
    canReleaseDeposit,
    isReleasingDeposit,
    showReleaseForm,
    setShowReleaseForm,
    releaseReason,
    setReleaseReason,
    isManualRelease,
    setIsManualRelease,
    handleReleaseDeposit,
    canReview,
    isReviewing,
    showReviewForm,
    setShowReviewForm,
    reviewNotes,
    setReviewNotes,
    handleReviewPayment,
    isTenantProofReview,
  };
}
