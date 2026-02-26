import { z } from "zod";
import {
  PaymentRecordType,
  PaymentMethod,
} from "@interfaces/payment.interface";

export const recordManualPaymentSchema = z.object({
  leaseOrTenant: z.string().min(1, "Please select a lease or tenant"),
  paymentType: z.nativeEnum(PaymentRecordType, {
    required_error: "Payment type is required",
  }),
  paymentMethod: z.nativeEnum(PaymentMethod, {
    required_error: "Payment method is required",
  }),
  amount: z
    .number({ invalid_type_error: "Amount must be a number" })
    .min(0.01, "Amount must be greater than 0"),
  paidAt: z.string().min(1, "Payment date is required"),
  month: z.string().optional(),
  year: z.string().optional(),
  description: z.string().optional(),
  receiptFile: z.any().optional(),
});

export const createPaymentSchema = z
  .object({
    leaseOrTenant: z.string().min(1, "Please select a lease or tenant"),
    paymentType: z.nativeEnum(PaymentRecordType, {
      required_error: "Payment type is required",
    }),
    dueDate: z.string().min(1, "Due date is required"),
    month: z.string().optional(),
    year: z.string().optional(),
    daysLate: z.string().optional(),
    notes: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.paymentType === PaymentRecordType.RENT) {
        return data.month && data.year;
      }
      return true;
    },
    {
      message: "Month and year are required for rent payments",
      path: ["month"],
    }
  )
  .refine(
    (data) => {
      if (data.paymentType === PaymentRecordType.LATE_FEE) {
        return data.daysLate && parseInt(data.daysLate) > 0;
      }
      return true;
    },
    {
      message: "Days late is required for late fee payments",
      path: ["daysLate"],
    }
  );

export type RecordManualPaymentFormValues = z.infer<
  typeof recordManualPaymentSchema
>;
export type CreatePaymentFormValues = z.infer<typeof createPaymentSchema>;

export const defaultRecordManualPaymentValues: Partial<RecordManualPaymentFormValues> =
  {
    leaseOrTenant: "",
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.CASH,
    amount: 0,
    paidAt: "",
    month: "",
    year: "",
    description: "",
  };

export const defaultCreatePaymentValues: Partial<CreatePaymentFormValues> = {
  leaseOrTenant: "",
  paymentType: PaymentRecordType.RENT,
  dueDate: "",
  month: new Date().getMonth() + 1 + "",
  year: new Date().getFullYear() + "",
  daysLate: "",
  notes: "",
};
