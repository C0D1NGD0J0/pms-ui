import { z } from "zod";
import { endOfToday, parseISO, isValid, isAfter } from "date-fns";
import {
  PaymentRecordType,
  PaymentMethod,
} from "@interfaces/payment.interface";

// ── Create Payment Request (PM-initiated) ────────────────────────────────────

export const createPaymentSchema = z
  .object({
    selectedValue: z.string().min(1, "Please select a lease"),
    template: z.enum([
      "first_month",
      "monthly_rent",
      "last_month",
      "maintenance",
      "late_fee",
    ]),
    dueDate: z.string().min(1, "Due date is required"),
    daysLate: z.string().optional(),
    notes: z.string().optional(),
    notifyByEmail: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.template === "late_fee") {
        return data.daysLate && parseInt(data.daysLate) > 0;
      }
      return true;
    },
    {
      message: "Days late is required for a late fee",
      path: ["daysLate"],
    }
  );

export type CreatePaymentFormValues = z.infer<typeof createPaymentSchema>;

export const defaultCreatePaymentValues: CreatePaymentFormValues = {
  selectedValue: "",
  template: "monthly_rent",
  dueDate: "",
  daysLate: "",
  notes: "",
  notifyByEmail: false,
};

// ── Record Manual Payment ────────────────────────────────────────────────────

const isFuturePaymentDate = (value: string): boolean => {
  const date = parseISO(value);
  return isValid(date) && isAfter(date, endOfToday());
};

export const recordManualPaymentSchema = z.object({
  leaseOrTenant: z.string().optional(),
  propertyId: z.string().optional(),
  unitId: z.string().optional(),
  tenantUid: z.string().optional(),
  paymentType: z.nativeEnum(PaymentRecordType, {
    error: "Payment type is required",
  }),
  // Online payments only come from the payment gateway — never from a manual entry
  paymentMethod: z
    .nativeEnum(PaymentMethod, {
      error: "Payment method is required",
    })
    .refine((method) => method !== PaymentMethod.ONLINE, {
      message: "Online payments are recorded automatically",
    }),
  baseAmount: z
    .number({ error: "Amount must be a number" })
    .min(0.01, "Amount must be greater than 0"),
  processingFee: z
    .number({ error: "Fee must be a number" })
    .min(0, "Fee cannot be negative")
    .optional(),
  paidAt: z
    .string()
    .min(1, "Payment date is required")
    .refine((value) => !isFuturePaymentDate(value), {
      message: "Payment date cannot be in the future",
    }),
  // Open charge being settled; empty = let the API match one or record a new payment
  pytuid: z.string().optional(),
  month: z.string().optional(),
  year: z.string().optional(),
  description: z.string().optional(),
});

export type RecordManualPaymentFormValues = z.infer<
  typeof recordManualPaymentSchema
>;

export const defaultRecordManualPaymentValues: RecordManualPaymentFormValues = {
  leaseOrTenant: "",
  propertyId: "",
  unitId: "",
  tenantUid: "",
  paymentType: PaymentRecordType.RENT,
  paymentMethod: PaymentMethod.CASH,
  baseAmount: 0,
  processingFee: 0,
  paidAt: "",
  pytuid: "",
  month: "",
  year: "",
  description: "",
};

// ── Tenant proof of an offline payment ───────────────────────────────────────
// Mirrors the API: every field is required, and the amount is the full charge.

export const paymentProofSchema = z.object({
  amount: z
    .number({ error: "Amount must be a number" })
    .min(0.01, "Amount must be greater than 0"),
  paidAt: z
    .string()
    .min(1, "Payment date is required")
    .refine((value) => !isFuturePaymentDate(value), {
      message: "Payment date cannot be in the future",
    }),
  bankName: z.string().trim().min(1, "Bank name is required").max(100),
  senderName: z.string().trim().min(1, "Sender name is required").max(100),
  reference: z.string().trim().min(1, "Reference is required").max(100),
});

export type PaymentProofFormValues = z.infer<typeof paymentProofSchema>;

// ── Payout bank account (Nigerian accounts) ──────────────────────────────────
// Mirrors the API. Bank codes come from the bank list and can contain letters (e.g. "035A").

export const payoutBankAccountSchema = z.object({
  bankCode: z
    .string()
    .trim()
    .min(1, "Please choose your bank")
    .regex(/^[0-9A-Za-z]{2,12}$/, "Please choose your bank"),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Account number must be 10 digits"),
});

export type PayoutBankAccountFormValues = z.infer<
  typeof payoutBankAccountSchema
>;
