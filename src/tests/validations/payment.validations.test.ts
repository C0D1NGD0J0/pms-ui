import { payoutBankAccountSchema } from "@validations/payment.validations";

describe("payoutBankAccountSchema", () => {
  // Real codes from Paystack's Nigerian bank list, including ones with letters
  it.each(["058", "035A", "MFB51116M", "00zap", "09"])(
    "accepts bank code %s",
    (bankCode) => {
      const result = payoutBankAccountSchema.safeParse({
        bankCode,
        accountNumber: "0123456789",
      });
      expect(result.success).toBe(true);
    }
  );

  it.each([
    { bankCode: "", accountNumber: "0123456789" },
    { bankCode: "058-1", accountNumber: "0123456789" },
    { bankCode: "058", accountNumber: "12345" },
    { bankCode: "058", accountNumber: "01234567ab" },
  ])("rejects %o", (values) => {
    expect(payoutBankAccountSchema.safeParse(values).success).toBe(false);
  });
});
