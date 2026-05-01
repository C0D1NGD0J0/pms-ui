import { z } from "zod";

// ── Log Expense ──────────────────────────────────────────────────────────────

export const logExpenseSchema = z.object({
  propertyId: z.string().min(1, "Property is required"),
  category: z.string().min(1, "Category is required"),
  date: z.string().min(1, "Date is required"),
  amount: z
    .number({ invalid_type_error: "Amount must be a number" })
    .min(0.01, "Amount must be greater than 0"),
  description: z.string().min(1, "Description is required"),
  vendor: z.string().optional(),
  paymentMethod: z.string().min(1, "Payment method is required"),
  notes: z.string().optional(),
});

export type LogExpenseFormValues = z.infer<typeof logExpenseSchema>;

export const defaultLogExpenseValues: LogExpenseFormValues = {
  propertyId: "",
  category: "",
  date: new Date().toISOString().split("T")[0],
  amount: 0,
  description: "",
  vendor: "",
  paymentMethod: "",
  notes: "",
};
