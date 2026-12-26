import enMessages from "@src/i18n/messages/en.json";
import {
  PaymentRecordStatus,
  PaymentMethodData,
  PaymentErrorCode,
  PaymentRecord,
} from "@interfaces/payment.interface";
import {
  isVendorPayoutReversalRequiredError,
  getOverduePaymentSummary,
  formatPaymentMethodLabel,
  isVoidableManualPayment,
  getPendingRefundAmount,
  MANUAL_PAYMENT_ERRORS,
  getManualPaymentError,
  isPartiallyRefunded,
  getRefundedAmount,
  getRefundDetails,
} from "@utils/paymentHelpers";

const apiError = (message: string) => ({ response: { data: { message } } });
const codedApiError = (code: PaymentErrorCode, message: string) => ({
  response: { data: { message, code } },
});

describe("paymentHelpers", () => {
  describe("getRefundedAmount", () => {
    it("prefers the cumulative refund.amount from the detail endpoint", () => {
      expect(getRefundedAmount({ refund: { amount: 2500 } })).toBe(2500);
    });

    it("falls back to the list endpoint's refundAmount, then 0", () => {
      expect(getRefundedAmount({ refundAmount: 1200 })).toBe(1200);
      expect(getRefundedAmount({})).toBe(0);
    });
  });

  describe("getPendingRefundAmount", () => {
    it("uses the staged pendingAmount, not what was already refunded", () => {
      expect(
        getPendingRefundAmount({
          baseAmount: 100000,
          refund: { amount: 25000, pendingAmount: 75000 },
        })
      ).toBe(75000);
    });

    it("falls back to refund.amount for refunds staged before pendingAmount, then the full deposit", () => {
      expect(
        getPendingRefundAmount({
          baseAmount: 100000,
          refund: { amount: 90000 },
        })
      ).toBe(90000);
      expect(getPendingRefundAmount({ baseAmount: 100000 })).toBe(100000);
    });
  });

  describe("getRefundDetails", () => {
    it("reads the refund subdocument including failure info", () => {
      const details = getRefundDetails({
        refund: {
          amount: 500,
          reason: "Overcharge",
          failureReason: "card_declined",
          vendorTransferReversalId: "trr_1",
          processedAt: "2026-12-06T10:00:00.000Z",
        },
      } as PaymentRecord);

      expect(details).toMatchObject({
        amount: 500,
        reason: "Overcharge",
        failureReason: "card_declined",
        vendorTransferReversalId: "trr_1",
        processedAt: "2026-12-06T10:00:00.000Z",
      });
    });
  });

  describe("isPartiallyRefunded", () => {
    it("is true only for PAID payments with a refunded amount", () => {
      expect(isPartiallyRefunded(PaymentRecordStatus.PAID, 100)).toBe(true);
      expect(isPartiallyRefunded(PaymentRecordStatus.PAID, 0)).toBe(false);
      expect(isPartiallyRefunded(PaymentRecordStatus.PAID)).toBe(false);
      expect(isPartiallyRefunded(PaymentRecordStatus.REFUNDED, 100)).toBe(
        false
      );
    });
  });

  describe("isVoidableManualPayment", () => {
    it("allows manual PAID entries without a gateway charge", () => {
      expect(
        isVoidableManualPayment({
          status: PaymentRecordStatus.PAID,
          isManualEntry: true,
        } as PaymentRecord)
      ).toBe(true);
    });

    it("rejects online or unpaid payments", () => {
      expect(
        isVoidableManualPayment({
          status: PaymentRecordStatus.PAID,
          isManualEntry: true,
          gatewayChargeId: "ch_1",
        } as PaymentRecord)
      ).toBe(false);
      expect(
        isVoidableManualPayment({
          status: PaymentRecordStatus.PENDING,
          isManualEntry: true,
        } as PaymentRecord)
      ).toBe(false);
    });
  });

  describe("isVendorPayoutReversalRequiredError", () => {
    it("detects the error by its code", () => {
      expect(
        isVendorPayoutReversalRequiredError(
          codedApiError(
            PaymentErrorCode.VENDOR_PAYOUT_REVERSAL_REQUIRED,
            "Any wording"
          )
        )
      ).toBe(true);
    });

    it("trusts a different code over a matching message", () => {
      expect(
        isVendorPayoutReversalRequiredError(
          codedApiError(
            PaymentErrorCode.DEBIT_IN_PROGRESS,
            "The vendor has already been paid for this maintenance request."
          )
        )
      ).toBe(false);
    });

    it("falls back to the message when the response has no code", () => {
      expect(
        isVendorPayoutReversalRequiredError(
          apiError(
            "The vendor has already been paid for this maintenance request. To refund the tenant, confirm that the vendor payout should be reversed (reverseVendorTransfer: true)."
          )
        )
      ).toBe(true);
      expect(
        isVendorPayoutReversalRequiredError(apiError("Stripe refund failed"))
      ).toBe(false);
    });
  });

  describe("getManualPaymentError", () => {
    it.each([
      [
        PaymentErrorCode.CHARGE_SELECTION_REQUIRED,
        "pytuid",
        "manualErrors.chargeSelectionRequired",
      ],
      [
        PaymentErrorCode.CHARGE_ALREADY_SETTLED,
        "pytuid",
        "manualErrors.chargeAlreadySettled",
      ],
      [
        PaymentErrorCode.DEBIT_IN_PROGRESS,
        "pytuid",
        "manualErrors.debitInProgress",
      ],
      [
        PaymentErrorCode.AMOUNT_MISMATCH,
        "baseAmount",
        "manualErrors.amountMismatch",
      ],
    ])("maps code %s to field %s", (code, field, messageKey) => {
      expect(
        getManualPaymentError(codedApiError(code, "Reworded API message"))
      ).toEqual({ field, messageKey });
    });

    it("every mapped code has a translation in en.json", () => {
      const manualErrors: Record<string, string> =
        enMessages.payments.manualErrors;
      Object.values(MANUAL_PAYMENT_ERRORS).forEach((rule) => {
        const key = String(rule?.messageKey).replace("manualErrors.", "");
        expect(manualErrors[key]).toEqual(expect.any(String));
      });
    });

    it("does not regex-match the message when an unrelated code is present", () => {
      expect(
        getManualPaymentError(
          codedApiError(
            PaymentErrorCode.VENDOR_PAYOUT_REVERSAL_REQUIRED,
            "Choose the charge being paid"
          )
        )
      ).toEqual({ apiMessage: "Choose the charge being paid" });
    });

    describe("fallback for responses without a code", () => {
      it("maps the ambiguous-charge error to the charge field", () => {
        expect(
          getManualPaymentError(
            apiError(
              "This tenant has 2 open rent charge(s) that this payment could be for. Choose the charge being paid (pytuid) so it is settled instead of recorded twice."
            )
          )
        ).toEqual({
          field: "pytuid",
          messageKey: "manualErrors.chargeSelectionRequired",
        });
      });

      it("maps the amount mismatch to the amount field", () => {
        expect(
          getManualPaymentError(
            apiError(
              "The amount must match the charge being settled (150000 cents, PYT1). Partial manual payments are not supported."
            )
          ).field
        ).toBe("baseAmount");
      });

      it("maps bank debit in progress, already-paid and future-date errors", () => {
        expect(
          getManualPaymentError(
            apiError(
              "A bank debit for this charge is already in progress. Wait for it to settle before recording a manual payment."
            )
          ).messageKey
        ).toBe("manualErrors.debitInProgress");
        expect(
          getManualPaymentError(
            apiError(
              "This charge is already paid (PYT1) and cannot be paid again"
            )
          )
        ).toEqual({
          field: "pytuid",
          messageKey: "manualErrors.chargeAlreadySettled",
        });
        expect(
          getManualPaymentError(
            apiError("Payment date cannot be in the future")
          )
        ).toEqual({
          field: "paidAt",
          messageKey: "manualErrors.futurePaymentDate",
        });
      });
    });

    it("passes other API messages through", () => {
      expect(getManualPaymentError(apiError("Tenant not found"))).toEqual({
        apiMessage: "Tenant not found",
      });
    });

    it("uses the generic key when there is no message at all", () => {
      expect(getManualPaymentError({})).toEqual({
        messageKey: "manualErrors.generic",
      });
    });
  });
});

describe("formatPaymentMethodLabel", () => {
  const method = {
    hasPaymentMethod: true,
    bankName: "td",
    last4: "6789",
    card: { hasCard: true, brand: "visa", last4: "4081" },
  } as unknown as PaymentMethodData;

  it("labels the bank account or the card", () => {
    expect(formatPaymentMethodLabel(method, "bank")).toBe("Td ···· 6789");
    expect(formatPaymentMethodLabel(method, "card")).toBe("Visa ···· 4081");
  });

  it("shows a Paystack account's saved card by default", () => {
    expect(formatPaymentMethodLabel(method)).toBe("Td ···· 6789");
    expect(formatPaymentMethodLabel({ ...method, provider: "paystack" })).toBe(
      "Visa ···· 4081"
    );
  });

  it("falls back to the debit type, then a plain name", () => {
    expect(
      formatPaymentMethodLabel({
        ...method,
        bankName: undefined,
        type: "us_bank_account",
      } as PaymentMethodData)
    ).toBe("Us Bank Account ···· 6789");
    expect(
      formatPaymentMethodLabel({ hasPaymentMethod: false } as PaymentMethodData)
    ).toBe("Bank account");
  });
});

describe("getOverduePaymentSummary", () => {
  const charge = (
    status: PaymentRecordStatus,
    baseAmount: number,
    dueDate: string
  ) => ({ status, baseAmount, dueDate, currency: "CAD" });

  it("returns null when nothing is overdue", () => {
    expect(
      getOverduePaymentSummary([
        charge(PaymentRecordStatus.PENDING, 210000, "2027-01-01"),
        charge(PaymentRecordStatus.PAID, 210000, "2026-11-01"),
      ])
    ).toBeNull();
  });

  it("totals overdue charges and finds the oldest due date", () => {
    expect(
      getOverduePaymentSummary([
        charge(PaymentRecordStatus.PENDING, 210000, "2027-01-01"),
        charge(PaymentRecordStatus.OVERDUE, 210000, "2026-12-01"),
        charge(PaymentRecordStatus.OVERDUE, 5000, "2026-11-15"),
      ])
    ).toEqual({
      count: 2,
      totalAmount: 215000,
      currency: "CAD",
      oldestDueDate: "2026-11-15",
    });
  });
});
