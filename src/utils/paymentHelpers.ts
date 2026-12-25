import { getApiErrorMessage, getApiErrorCode, humanize } from "@utils/helpers";
import {
  PaymentRecordStatus,
  PaymentMethodData,
  PaymentRefundInfo,
  PaymentErrorCode,
  PaymentListItem,
  PaymentRecord,
} from "@interfaces/payment.interface";

export interface OverduePaymentSummary {
  count: number;
  totalAmount: number; // cents, base amounts (what the payments table shows)
  currency?: string;
  oldestDueDate: string;
}

/** Overdue charges in a payment list, rolled up for an attention banner; null when none */
export const getOverduePaymentSummary = (
  payments: Pick<
    PaymentListItem,
    "status" | "baseAmount" | "currency" | "dueDate"
  >[]
): OverduePaymentSummary | null => {
  const overdue = payments.filter(
    (payment) => payment.status === PaymentRecordStatus.OVERDUE
  );
  if (overdue.length === 0) return null;

  return {
    count: overdue.length,
    totalAmount: overdue.reduce((sum, payment) => sum + payment.baseAmount, 0),
    currency: overdue[0].currency,
    oldestDueDate: overdue.reduce(
      (oldest, payment) =>
        payment.dueDate < oldest ? payment.dueDate : oldest,
      overdue[0].dueDate
    ),
  };
};

/** Cumulative refunded cents — detail returns `refund.amount`, the list returns `refundAmount` */
export const getRefundedAmount = (payment: {
  refund?: Pick<PaymentRefundInfo, "amount">;
  refundAmount?: number;
}): number => payment.refund?.amount ?? payment.refundAmount ?? 0;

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

/** Refund details from the detail endpoint's `refund` subdocument */
export const getRefundDetails = (payment: PaymentRecord) => ({
  amount: getRefundedAmount(payment),
  refundedAt: payment.refund?.refundedAt,
  refundedBy: payment.refund?.refundedBy,
  reason: payment.refund?.reason,
  gatewayRefundId: payment.refund?.gatewayRefundId,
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

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Short label for a tenant's saved payment method, e.g. "Visa ···· 4081" or "Td ···· 6789".
 * `card` labels the saved card; `bank` the bank account. Without a part, a Paystack account
 * shows its saved card and everyone else their bank account.
 */
export const formatPaymentMethodLabel = (
  method: PaymentMethodData,
  part?: "card" | "bank"
): string => {
  const useCard =
    part === "card" ||
    (part === undefined &&
      method.provider === "paystack" &&
      !!method.card?.last4);
  const name = useCard
    ? method.card?.brand
      ? capitalize(method.card.brand)
      : "Card"
    : method.bankName
      ? capitalize(method.bankName)
      : method.type
        ? humanize(method.type)
        : "Bank account";
  const last4 = useCard ? method.card?.last4 : method.last4;
  return last4 ? `${name} ···· ${last4}` : name;
};
