import { z } from "zod";
import {
  MR_AVAILABILITY_WINDOWS,
  MR_CATEGORIES,
  MR_PRIORITIES,
  MRCategory,
} from "@interfaces/maintenanceRequest.interface";

export const maintenanceCreateSchema = z.object({
  propertyId: z.string().min(1, "Property is required"),
  unitId: z.string().optional(),
  locationDescription: z.string().max(200).optional(),
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(120, "Title too long"),
  description: z.string().min(10, "Please provide a detailed description"),
  category: z.enum(MR_CATEGORIES, {
    errorMap: () => ({ message: "Category is required" }),
  }),
  priority: z.enum(MR_PRIORITIES).default("medium"),
  permissionToEnter: z.boolean(),
  hasPets: z.boolean(),
  preferredDate: z.string().min(1, "Preferred date is required"),
  availability: z
    .array(z.enum(MR_AVAILABILITY_WINDOWS))
    .min(1, "Select at least one availability window"),
});

export type MaintenanceCreateFormValues = z.infer<
  typeof maintenanceCreateSchema
>;

export const defaultMaintenanceCreateValues: MaintenanceCreateFormValues = {
  propertyId: "",
  unitId: "",
  locationDescription: "",
  title: "",
  description: "",
  category: undefined as unknown as MRCategory,
  priority: "medium",
  permissionToEnter: false,
  hasPets: false,
  preferredDate: "",
  availability: [],
};

// ── Work order submission ─────────────────────────────────────────────────────

export const workOrderSchema = z.object({
  scope: z
    .string()
    .refine((v) => v.replace(/<[^>]*>/g, "").trim().length >= 10, {
      message: "Scope must be at least 10 characters",
    }),
  estimatedCost: z.string(),
  notes: z.string(),
  scheduledDate: z.string(),
  scheduledTime: z.string(),
  invoiceSource: z.enum(["manual", "quickbooks", "freshbooks", "jobber"]),
  externalInvoiceId: z.string(),
  externalInvoiceUrl: z.string(),
});

export type WorkOrderFormValues = z.infer<typeof workOrderSchema>;

export const defaultWorkOrderValues: WorkOrderFormValues = {
  scope: "",
  estimatedCost: "",
  notes: "",
  scheduledDate: "",
  scheduledTime: "",
  invoiceSource: "manual",
  externalInvoiceId: "",
  externalInvoiceUrl: "",
};

// ── Invoice submission ────────────────────────────────────────────────────────

export const lineItemSchema = z.object({
  description: z.string().min(1, "Description is required"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  unitPrice: z.string(),
  amountInCents: z.number(),
});

export type LineItemFormValue = z.infer<typeof lineItemSchema>;

export const invoiceSubmitSchema = z.object({
  description: z.string().min(3, "Description is required"),
  amount: z.string().min(1, "Amount is required"),
  lineItems: z.array(lineItemSchema).default([]),
  attachment: z
    .object({ url: z.string(), key: z.string(), filename: z.string() })
    .optional(),
});

export type InvoiceSubmitFormValues = z.infer<typeof invoiceSubmitSchema>;

export const defaultInvoiceSubmitValues: InvoiceSubmitFormValues = {
  description: "",
  amount: "",
  lineItems: [],
  attachment: undefined,
};
