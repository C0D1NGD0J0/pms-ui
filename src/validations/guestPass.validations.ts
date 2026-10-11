import { z } from "zod";

// ── Tenant / Guest Pass Form ──────────────────────────────────────────────────

export const createGuestPassSchema = z
  .object({
    visitorName: z
      .string()
      .min(2, "Visitor name is required")
      .max(100, "Name must be under 100 characters"),
    purpose: z
      .string()
      .max(200, "Purpose must be under 200 characters")
      .optional(),
    sendViaSms: z.boolean(),
    sendViaEmail: z.boolean(),
    visitorPhone: z.string().optional(),
    visitorEmail: z
      .string()
      .email("Invalid email")
      .optional()
      .or(z.literal("")),
    expiryMinutes: z.number().min(15).max(120),
    hostNotes: z
      .string()
      .max(500, "Note must be under 500 characters")
      .optional(),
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
  sendViaSms: false,
  sendViaEmail: false,
  visitorPhone: "",
  visitorEmail: "",
  expiryMinutes: 30,
  hostNotes: "",
};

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
    purpose: z
      .string()
      .max(200, "Purpose must be under 200 characters")
      .optional(),
    sendViaSms: z.boolean(),
    sendViaEmail: z.boolean(),
    visitorPhone: z.string().optional(),
    visitorEmail: z
      .string()
      .email("Invalid email")
      .optional()
      .or(z.literal("")),
    expiryMinutes: z.number().min(15).max(120),
    hostNotes: z
      .string()
      .max(500, "Note must be under 500 characters")
      .optional(),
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
  sendViaSms: false,
  sendViaEmail: false,
  visitorPhone: "",
  visitorEmail: "",
  expiryMinutes: 30,
  hostNotes: "",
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

// ── Revoke ────────────────────────────────────────────────────────────────────

// Mirrors the API's GuestPassValidations.revokePass (trimmed, max 500, optional)
export const REVOKE_REASON_MAX_LENGTH = 500;

export const revokeGuestPassSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(
      REVOKE_REASON_MAX_LENGTH,
      `Reason must be ${REVOKE_REASON_MAX_LENGTH} characters or fewer`
    ),
});

export type RevokeGuestPassFormValues = z.infer<typeof revokeGuestPassSchema>;

export const PURPOSE_OPTIONS = [
  { value: "", label: "Select purpose (optional)" },
  { value: "Delivery", label: "Delivery" },
  { value: "Personal visit", label: "Personal visit" },
  { value: "Contractor", label: "Contractor / Repair" },
  { value: "Moving", label: "Moving in/out assistance" },
  { value: "Other", label: "Other" },
];

// Includes 30 — the form default (and the API default)
export const EXPIRY_OPTIONS = [
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 45, label: "45 min" },
  { value: 60, label: "1 hour" },
];
