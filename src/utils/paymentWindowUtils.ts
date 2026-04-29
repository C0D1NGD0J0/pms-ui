import { startOfDay, parseISO, addDays, isAfter, subDays } from "date-fns";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentListItem,
} from "@interfaces/payment.interface";

/**
 * Maximum number of manual retry attempts a tenant can make on a FAILED payment.
 * After this cap the Retry button is replaced with a disabled "Max retries reached" button.
 */
export const MAX_PAYMENT_RETRIES = 3;

/**
 * Whether a tenant can retry a previously-failed payment.
 * FAILED rent or maintenance charges are retryable up to MAX_PAYMENT_RETRIES times.
 */
export function isPaymentRetryable(
  record: Pick<PaymentListItem, "status" | "paymentType" | "failure">
): boolean {
  return (
    record.status === PaymentRecordStatus.FAILED &&
    (record.paymentType === PaymentRecordType.RENT ||
      record.paymentType === PaymentRecordType.MAINTENANCE) &&
    (record.failure?.retryCount ?? 0) < MAX_PAYMENT_RETRIES
  );
}

/**
 * Whether a tenant can initiate payment for a given record right now.
 *
 * Rules:
 *  - Maintenance (PENDING/OVERDUE): always actionable — no date window.
 *  - Rent PENDING:  today ≥ dueDate − 7 days
 *    (cron creates records 7 days ahead, so a PENDING rent record is already in range;
 *    guard exists for edge cases where records are created far in advance)
 *  - Rent OVERDUE:  today ≤ dueDate + gracePeriodDays
 *    (Stripe auto-advance handles normal collection; grace window still allows tenant to pay)
 */
export function isPaymentActionable(
  record: Pick<PaymentListItem, "status" | "paymentType" | "dueDate">,
  gracePeriodDays = 5
): boolean {
  const { status, paymentType, dueDate } = record;

  if (
    status !== PaymentRecordStatus.PENDING &&
    status !== PaymentRecordStatus.OVERDUE
  )
    return false;

  if (paymentType === PaymentRecordType.MAINTENANCE) return true;
  if (paymentType !== PaymentRecordType.RENT) return false;

  const today = startOfDay(new Date());
  const due = startOfDay(parseISO(dueDate));

  if (status === PaymentRecordStatus.PENDING) {
    // today >= due - 7
    return !isAfter(subDays(due, 7), today);
  }

  // OVERDUE: today <= due + gracePeriodDays
  return !isAfter(today, addDays(due, gracePeriodDays));
}
