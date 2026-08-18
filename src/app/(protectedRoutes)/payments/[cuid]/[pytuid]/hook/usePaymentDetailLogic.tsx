"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useExternalLink } from "@hooks/useExternalLink";
import { useNotification } from "@hooks/useNotification";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  PaymentRecordStatus,
  PaymentRecordType,
} from "@interfaces/payment.interface";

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
  const permission = useUnifiedPermissions();
  const { openNotification } = useNotification();
  const { openExternal, ExternalLinkModal } = useExternalLink();
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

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

  const handleCancelPayment = async () => {
    try {
      await cancelPayment();
      setShowCancelConfirm(false);
      router.push(`/payments/${cuid}`);
    } catch {
      // error handled by mutation
    }
  };

  const handleRefundPayment = async () => {
    try {
      const data: { amount?: number; reason?: string } = {};

      if (refundAmount) {
        const amountNumber = parseFloat(refundAmount);
        const isValidNumber = Number.isFinite(amountNumber) && amountNumber > 0;

        let exceedsPayment = false;
        if (payment && typeof payment.baseAmount === "number") {
          exceedsPayment = amountNumber * 100 > payment.baseAmount;
        }

        if (!isValidNumber || exceedsPayment) {
          openNotification(
            "error",
            "Invalid refund amount",
            "Please enter a valid refund amount greater than 0 that does not exceed the original payment amount."
          );
          return;
        }

        data.amount = Math.round(amountNumber * 100);
      }
      if (refundReason.trim()) data.reason = refundReason.trim();
      await refundPayment(data);
      setShowRefundForm(false);
      setRefundAmount("");
      setRefundReason("");
    } catch {
      // error handled by mutation
    }
  };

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
    permission.canUpdatePayment() &&
    (payment.status === PaymentRecordStatus.PENDING ||
      payment.status === PaymentRecordStatus.OVERDUE ||
      payment.status === PaymentRecordStatus.FAILED);

  const canRefund =
    payment &&
    permission.canUpdatePayment() &&
    payment.status === PaymentRecordStatus.PAID &&
    !!payment.gatewayChargeId;

  // Button enabled only once the receipt URL is on the record
  const canDownloadReceipt = !!(
    payment?.receipt?.url || payment?.invoiceDocument?.url
  );

  const canPayVendor =
    !!payment &&
    permission.canUpdatePayment() &&
    payment.paymentType === PaymentRecordType.MAINTENANCE &&
    payment.status === PaymentRecordStatus.PAID &&
    !!payment.maintenanceRequestUid &&
    payment.vendorPayout?.status !== "paid";

  const canReleaseDeposit =
    !!payment &&
    permission.canUpdatePayment() &&
    payment.status === PaymentRecordStatus.PENDING_REFUND;

  const canReview =
    !!payment &&
    permission.canUpdatePayment() &&
    !!payment.managerReviewRequired;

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

  const handleReviewPayment = async () => {
    try {
      await reviewPayment({ notes: reviewNotes.trim() || undefined });
      setShowReviewForm(false);
      setReviewNotes("");
    } catch {
      // error handled by mutation
    }
  };

  const totalAmount = payment ? payment.baseAmount : 0;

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
    canPayVendor,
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
  };
}
