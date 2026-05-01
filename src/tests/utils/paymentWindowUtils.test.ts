import {
  PaymentRecordStatus,
  PaymentRecordType,
} from "@interfaces/payment.interface";
import {
  isPaymentActionable,
  MAX_PAYMENT_RETRIES,
  isPaymentRetryable,
} from "@utils/paymentWindowUtils";

// Helpers to build ISO date strings relative to today
function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function makeRecord(
  status: PaymentRecordStatus,
  paymentType: PaymentRecordType,
  dueDateOffset: number
) {
  return { status, paymentType, dueDate: daysFromNow(dueDateOffset) };
}

// ─── Maintenance ─────────────────────────────────────────────────────────────

describe("isPaymentActionable — maintenance", () => {
  it("returns true for PENDING maintenance regardless of due date", () => {
    expect(
      isPaymentActionable(
        makeRecord(
          PaymentRecordStatus.PENDING,
          PaymentRecordType.MAINTENANCE,
          30
        )
      )
    ).toBe(true);
  });

  it("returns true for OVERDUE maintenance regardless of due date", () => {
    expect(
      isPaymentActionable(
        makeRecord(
          PaymentRecordStatus.OVERDUE,
          PaymentRecordType.MAINTENANCE,
          -20
        )
      )
    ).toBe(true);
  });

  it("returns false for PAID maintenance", () => {
    expect(
      isPaymentActionable(
        makeRecord(PaymentRecordStatus.PAID, PaymentRecordType.MAINTENANCE, -5)
      )
    ).toBe(false);
  });
});

// ─── Rent — PENDING window (today ≥ dueDate − 7) ────────────────────────────

describe("isPaymentActionable — rent PENDING", () => {
  it("returns false when due date is more than 7 days away", () => {
    expect(
      isPaymentActionable(
        makeRecord(PaymentRecordStatus.PENDING, PaymentRecordType.RENT, 8)
      )
    ).toBe(false);
  });

  it("returns true when due date is exactly 7 days away (boundary)", () => {
    expect(
      isPaymentActionable(
        makeRecord(PaymentRecordStatus.PENDING, PaymentRecordType.RENT, 7)
      )
    ).toBe(true);
  });

  it("returns true when due date is 5 days away", () => {
    expect(
      isPaymentActionable(
        makeRecord(PaymentRecordStatus.PENDING, PaymentRecordType.RENT, 5)
      )
    ).toBe(true);
  });

  it("returns true when due date is today", () => {
    expect(
      isPaymentActionable(
        makeRecord(PaymentRecordStatus.PENDING, PaymentRecordType.RENT, 0)
      )
    ).toBe(true);
  });

  it("returns true when due date is in the past (still PENDING)", () => {
    expect(
      isPaymentActionable(
        makeRecord(PaymentRecordStatus.PENDING, PaymentRecordType.RENT, -1)
      )
    ).toBe(true);
  });
});

// ─── Rent — OVERDUE window (today ≤ dueDate + grace) ────────────────────────

describe("isPaymentActionable — rent OVERDUE", () => {
  it("returns true when overdue by less than grace period (default 5)", () => {
    expect(
      isPaymentActionable(
        makeRecord(PaymentRecordStatus.OVERDUE, PaymentRecordType.RENT, -3)
      )
    ).toBe(true);
  });

  it("returns true on the last day of the grace period (boundary)", () => {
    expect(
      isPaymentActionable(
        makeRecord(PaymentRecordStatus.OVERDUE, PaymentRecordType.RENT, -5)
      )
    ).toBe(true);
  });

  it("returns false when overdue beyond the default grace period", () => {
    expect(
      isPaymentActionable(
        makeRecord(PaymentRecordStatus.OVERDUE, PaymentRecordType.RENT, -6)
      )
    ).toBe(false);
  });

  it("respects a custom grace period", () => {
    const record = makeRecord(
      PaymentRecordStatus.OVERDUE,
      PaymentRecordType.RENT,
      -10
    );
    expect(isPaymentActionable(record, 10)).toBe(true);
    expect(isPaymentActionable(record, 9)).toBe(false);
  });
});

// ─── Non-actionable statuses ─────────────────────────────────────────────────

describe("isPaymentActionable — non-actionable statuses", () => {
  const rentDueSoon = makeRecord(
    PaymentRecordStatus.PAID,
    PaymentRecordType.RENT,
    3
  );

  it.each([
    PaymentRecordStatus.PAID,
    PaymentRecordStatus.FAILED,
    PaymentRecordStatus.CANCELLED,
    PaymentRecordStatus.REFUNDED,
  ] as PaymentRecordStatus[])("returns false for status %s", (status) => {
    expect(isPaymentActionable({ ...rentDueSoon, status })).toBe(false);
  });
});

// ─── Late fee type ────────────────────────────────────────────────────────────

describe("isPaymentActionable — late_fee type", () => {
  it("returns false for a PENDING late_fee (not rent or maintenance)", () => {
    expect(
      isPaymentActionable(
        makeRecord(PaymentRecordStatus.PENDING, PaymentRecordType.LATE_FEE, 3)
      )
    ).toBe(false);
  });
});

// ─── isPaymentRetryable ───────────────────────────────────────────────────────

describe("isPaymentRetryable", () => {
  it("returns true for a FAILED rent payment with no failure history", () => {
    expect(
      isPaymentRetryable({
        status: PaymentRecordStatus.FAILED,
        paymentType: PaymentRecordType.RENT,
        failure: undefined,
      })
    ).toBe(true);
  });

  it("returns true for a FAILED maintenance payment with no failure history", () => {
    expect(
      isPaymentRetryable({
        status: PaymentRecordStatus.FAILED,
        paymentType: PaymentRecordType.MAINTENANCE,
        failure: undefined,
      })
    ).toBe(true);
  });

  it("returns false for a FAILED late_fee payment", () => {
    expect(
      isPaymentRetryable({
        status: PaymentRecordStatus.FAILED,
        paymentType: PaymentRecordType.LATE_FEE,
        failure: undefined,
      })
    ).toBe(false);
  });

  it.each([
    PaymentRecordStatus.PENDING,
    PaymentRecordStatus.OVERDUE,
    PaymentRecordStatus.PAID,
    PaymentRecordStatus.CANCELLED,
    PaymentRecordStatus.REFUNDED,
  ] as PaymentRecordStatus[])("returns false for status %s", (status) => {
    expect(
      isPaymentRetryable({
        status,
        paymentType: PaymentRecordType.RENT,
        failure: undefined,
      })
    ).toBe(false);
  });

  // ─── Retry cap cases ────────────────────────────────────────────────────────

  it("returns true when retryCount is below the cap (2 of 3)", () => {
    expect(
      isPaymentRetryable({
        status: PaymentRecordStatus.FAILED,
        paymentType: PaymentRecordType.RENT,
        failure: { retryCount: 2 },
      })
    ).toBe(true);
  });

  it("returns false when retryCount equals the cap (3)", () => {
    expect(
      isPaymentRetryable({
        status: PaymentRecordStatus.FAILED,
        paymentType: PaymentRecordType.RENT,
        failure: { retryCount: MAX_PAYMENT_RETRIES },
      })
    ).toBe(false);
  });

  it("returns false when retryCount exceeds the cap (5)", () => {
    expect(
      isPaymentRetryable({
        status: PaymentRecordStatus.FAILED,
        paymentType: PaymentRecordType.RENT,
        failure: { retryCount: 5 },
      })
    ).toBe(false);
  });

  it("returns true when failure is undefined (treated as retryCount 0)", () => {
    expect(
      isPaymentRetryable({
        status: PaymentRecordStatus.FAILED,
        paymentType: PaymentRecordType.RENT,
        failure: undefined,
      })
    ).toBe(true);
  });
});
