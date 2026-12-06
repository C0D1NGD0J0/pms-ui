import { getApiErrorMessage, getApiErrorCode } from "@utils/helpers";
import {
  PaymentRecordStatus,
  PaymentErrorCode,
  PaymentRecord,
} from "@interfaces/payment.interface";

/** Cumulative refunded cents — detail returns `refund.amount`, the list returns `refundAmount` */
export const getRefundedAmount = (
  payment: Pick<PaymentRecord, "refund" | "refundAmount">
): number => payment.refund?.amount ?? payment.refundAmount ?? 0;

/**
 * Cents a release will send back for a PENDING_REFUND deposit. Mirrors the API: refunds staged
 * before `pendingAmount` existed kept the staged amount in `refund.amount`.
 */
export const getPendingRefundAmount = (
  payment: Pick<PaymentRecord, "refund" | "baseAmount">
): number =>
  payment.refund?.pendingAmount ??
  payment.refund?.amount ??
  payment.baseAmount ??
  0;

/** Refund details from either the detail (`refund` subdocument) or legacy flat fields */
export const getRefundDetails = (payment: PaymentRecord) => ({
  amount: getRefundedAmount(payment),
  refundedAt: payment.refund?.refundedAt ?? payment.refundedAt,
  refundedBy: payment.refund?.refundedBy ?? payment.refundedBy,
  reason: payment.refund?.reason ?? payment.refundReason,
  gatewayRefundId: payment.refund?.gatewayRefundId ?? payment.gatewayRefundId,
  failureReason: payment.refund?.failureReason,
  failedAt: payment.refund?.failedAt,
  processedAt: payment.refund?.processedAt,
  vendorTransferReversalId: payment.refund?.vendorTransferReversalId,
});

/** Partial refunds keep the payment PAID; only a full refund moves it to REFUNDED */
export const isPartiallyRefunded = (
  status: PaymentRecordStatus,
  refundedAmount?: number
): boolean => status === PaymentRecordStatus.PAID && (refundedAmount ?? 0) > 0;

/** Manual (cash/cheque/transfer) PAID entries can be voided by managers and above */
export const isVoidableManualPayment = (payment: PaymentRecord): boolean =>
  payment.status === PaymentRecordStatus.PAID &&
  !!payment.isManualEntry &&
  !payment.gatewayChargeId;

// The API rejects refunds of maintenance charges whose vendor was already paid unless the
// PM confirms pulling the vendor payout back (reverseVendorTransfer: true).
const VENDOR_PAYOUT_REVERSAL_MESSAGE =
  /vendor has already been paid|reverseVendorTransfer/i;

/** Decides by the response `code`; the message regex only covers responses without a code */
export const isVendorPayoutReversalRequiredError = (
  error: unknown
): boolean => {
  const code = getApiErrorCode(error);
  if (code) return code === PaymentErrorCode.VENDOR_PAYOUT_REVERSAL_REQUIRED;
  return VENDOR_PAYOUT_REVERSAL_MESSAGE.test(getApiErrorMessage(error, ""));
};

export type ManualPaymentErrorField = "pytuid" | "baseAmount" | "paidAt";

/** Translation keys under the `payments` namespace */
export type ManualPaymentErrorKey =
  | "manualErrors.chargeSelectionRequired"
  | "manualErrors.amountMismatch"
  | "manualErrors.debitInProgress"
  | "manualErrors.chargeAlreadySettled"
  | "manualErrors.futurePaymentDate"
  | "manualErrors.generic";

export interface ManualPaymentErrorInfo {
  field?: ManualPaymentErrorField;
  /** Resolve with useTranslations("payments"); absent when the API message is shown as-is */
  messageKey?: ManualPaymentErrorKey;
  /** Untranslated API message, used only when there is no messageKey */
  apiMessage?: string;
}

type ManualPaymentErrorRule = Required<
  Pick<ManualPaymentErrorInfo, "field" | "messageKey">
>;

const CHARGE_SELECTION_REQUIRED: ManualPaymentErrorRule = {
  field: "pytuid",
  messageKey: "manualErrors.chargeSelectionRequired",
};
const AMOUNT_MISMATCH: ManualPaymentErrorRule = {
  field: "baseAmount",
  messageKey: "manualErrors.amountMismatch",
};
const DEBIT_IN_PROGRESS: ManualPaymentErrorRule = {
  field: "pytuid",
  messageKey: "manualErrors.debitInProgress",
};
const CHARGE_ALREADY_SETTLED: ManualPaymentErrorRule = {
  field: "pytuid",
  messageKey: "manualErrors.chargeAlreadySettled",
};
const FUTURE_PAYMENT_DATE: ManualPaymentErrorRule = {
  field: "paidAt",
  messageKey: "manualErrors.futurePaymentDate",
};

export const MANUAL_PAYMENT_ERRORS: Partial<
  Record<PaymentErrorCode, ManualPaymentErrorRule>
> = {
  [PaymentErrorCode.CHARGE_SELECTION_REQUIRED]: CHARGE_SELECTION_REQUIRED,
  [PaymentErrorCode.AMOUNT_MISMATCH]: AMOUNT_MISMATCH,
  [PaymentErrorCode.DEBIT_IN_PROGRESS]: DEBIT_IN_PROGRESS,
  [PaymentErrorCode.CHARGE_ALREADY_SETTLED]: CHARGE_ALREADY_SETTLED,
};

// Fallback for error responses that carry no `code` (e.g. request validation)
const MANUAL_PAYMENT_ERROR_PATTERNS: {
  pattern: RegExp;
  rule: ManualPaymentErrorRule;
}[] = [
  { pattern: /choose the charge being paid/i, rule: CHARGE_SELECTION_REQUIRED },
  { pattern: /amount must match the charge/i, rule: AMOUNT_MISMATCH },
  { pattern: /bank debit .* in progress/i, rule: DEBIT_IN_PROGRESS },
  {
    pattern:
      /already (been )?(paid|refunded|pending refund)|cannot be paid again/i,
    rule: CHARGE_ALREADY_SETTLED,
  },
  {
    pattern: /payment date cannot be in the future/i,
    rule: FUTURE_PAYMENT_DATE,
  },
];

/** Maps manual-entry API errors to a translation key and, where relevant, the form field */
export const getManualPaymentError = (
  error: unknown
): ManualPaymentErrorInfo => {
  const code = getApiErrorCode(error);
  const codeRule = code
    ? MANUAL_PAYMENT_ERRORS[code as PaymentErrorCode]
    : undefined;
  if (codeRule) return { ...codeRule };

  const apiMessage = getApiErrorMessage(error, "");
  const patternRule = code
    ? undefined
    : MANUAL_PAYMENT_ERROR_PATTERNS.find(({ pattern }) =>
        pattern.test(apiMessage)
      )?.rule;
  if (patternRule) return { ...patternRule };

  return apiMessage ? { apiMessage } : { messageKey: "manualErrors.generic" };
};
