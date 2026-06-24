import { z } from "zod";

// ── Tenant / Guest Pass Form ──────────────────────────────────────────────────

export const createGuestPassSchema = z
  .object({
    visitorName: z
      .string()
      .min(2, "Visitor name is required")
      .max(100, "Name must be under 100 characters"),
    purpose: z.string().optional(),
    sendViaSms: z.boolean(),
    sendViaEmail: z.boolean(),
    visitorPhone: z.string().optional(),
    visitorEmail: z.string().email("Invalid email").optional().or(z.literal("")),
    expiryMinutes: z.number().min(15).max(120),
    notifySecurity: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (!data.sendViaSms && !data.sendViaEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one delivery method must be selected",
        path: ["sendViaSms"],
      });
    }

    if (data.sendViaSms && !data.visitorPhone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Phone is required when sending via SMS",
        path: ["visitorPhone"],
      });
    }

    if (data.sendViaEmail && !data.visitorEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Email is required when sending via email",
        path: ["visitorEmail"],
      });
    }
  });

export type CreateGuestPassFormValues = z.infer<typeof createGuestPassSchema>;

export const defaultGuestPassValues: CreateGuestPassFormValues = {
  visitorName: "",
  purpose: "",
  sendViaSms: true,
  sendViaEmail: false,
  visitorPhone: "",
  visitorEmail: "",
  expiryMinutes: 30,
  notifySecurity: true,
};

// ── Admin / Manager Create Form ───────────────────────────────────────────────

export const createGuestPassAdminSchema = z
  .object({
    propertyId: z.string().min(1, "Property is required"),
    unitId: z.string().optional(),
    hostName: z
      .string()
      .min(2, "Host name is required")
      .max(100, "Name must be under 100 characters"),
    hostPhone: z.string().optional(),
    visitorName: z
      .string()
      .min(2, "Visitor name is required")
      .max(100, "Name must be under 100 characters"),
    purpose: z.string().optional(),
    sendViaSms: z.boolean(),
    sendViaEmail: z.boolean(),
    visitorPhone: z.string().optional(),
    visitorEmail: z.string().email("Invalid email").optional().or(z.literal("")),
    expiryMinutes: z.number().min(15).max(120),
    notifySecurity: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (!data.sendViaSms && !data.sendViaEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one delivery method must be selected",
        path: ["sendViaSms"],
      });
    }

    if (data.sendViaSms && !data.visitorPhone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Phone is required when sending via SMS",
        path: ["visitorPhone"],
      });
    }

    if (data.sendViaEmail && !data.visitorEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Email is required when sending via email",
        path: ["visitorEmail"],
      });
    }
  });

export type CreateGuestPassAdminFormValues = z.infer<
  typeof createGuestPassAdminSchema
>;

export const defaultGuestPassAdminValues: CreateGuestPassAdminFormValues = {
  propertyId: "",
  unitId: "",
  hostName: "",
  hostPhone: "",
  visitorName: "",
  purpose: "",
  sendViaSms: true,
  sendViaEmail: false,
  visitorPhone: "",
  visitorEmail: "",
  expiryMinutes: 30,
  notifySecurity: true,
};

// ── Code Validation ───────────────────────────────────────────────────────────

export const validateCodeSchema = z.object({
  code: z
    .string()
    .length(6, "Code must be 6 digits")
    .regex(/^\d{6}$/, "Code must be numeric"),
  propertyId: z.string().min(1, "Property is required"),
  entryNotes: z.string().max(500).optional(),
});

export type ValidateCodeFormValues = z.infer<typeof validateCodeSchema>;

// ── Shared Options ────────────────────────────────────────────────────────────

export const PURPOSE_OPTIONS = [
  { value: "", label: "Select purpose (optional)" },
  { value: "Delivery", label: "Delivery" },
  { value: "Personal visit", label: "Personal visit" },
  { value: "Contractor", label: "Contractor / Repair" },
  { value: "Moving", label: "Moving in/out assistance" },
  { value: "Other", label: "Other" },
];

export const EXPIRY_OPTIONS = [
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 45, label: "45 minutes" },
  { value: 60, label: "60 minutes (1 hour)" },
  { value: 90, label: "90 minutes (1.5 hours)" },
  { value: 120, label: "120 minutes (2 hours)" },
];
