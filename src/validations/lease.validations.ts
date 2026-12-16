import { z } from "zod";
import { toDateInputString } from "@utils/dateFormatter";
import { annualLeaseMinimumEndDate } from "@utils/leaseHelpers";
import {
  TERMINATION_REASON_CODES,
  SigningMethodEnum,
  PaymentMethodEnum,
  LeaseTypeEnum,
  UtilityEnum,
} from "@interfaces/lease.interface";

const leasePropertySchema = z.object({
  pid: z.string().min(1, "Property is required"),
  address: z.string().optional(),
  puid: z.string().optional(),
  managedBy: z.string().optional(),
  propertyType: z.string().optional(),
  hasUnits: z.boolean().optional(),
});

const leaseFeesSchema = z.object({
  rentAmount: z
    .union([z.string().transform((val) => Number(val)), z.number()])
    .refine((val) => !isNaN(val) && val > 0, {
      message: "Monthly rent must be a positive number",
    })
    .transform((val) => Number(val)),
  currency: z
    .string()
    .length(3, "Currency must be a 3-letter code")
    .default("USD"),
  rentDueDay: z
    .union([z.string().transform((val) => Number(val)), z.number()])
    .refine((val) => !isNaN(val) && val >= 1 && val <= 31, {
      message: "Rent due day must be between 1-31",
    })
    .transform((val) => Number(val)),
  securityDeposit: z
    .union([z.string().transform((val) => Number(val)), z.number()])
    .refine((val) => !isNaN(val) && val >= 0, {
      message: "Security deposit must be non-negative",
    })
    .transform((val) => Number(val)),
  lateFeeAmount: z
    .union([
      z
        .string()
        .refine((val) => val === "" || !isNaN(Number(val)), {
          message: "Must be a valid number",
        })
        .transform((val) => (val === "" ? 0 : Number(val))),
      z.number(),
    ])
    .refine((val) => val >= 0, {
      message: "Late fee amount must be non-negative",
    })
    .optional(),
  lateFeeDays: z
    .union([
      z
        .string()
        .refine((val) => val === "" || !isNaN(Number(val)), {
          message: "Must be a valid number",
        })
        .transform((val) => (val === "" ? 0 : Number(val))),
      z.number(),
    ])
    .refine((val) => val === 0 || val >= 1, {
      message: "Late fee days must be at least 1",
    })
    .optional(),
  lateFeeType: z.enum(["fixed", "percentage"]).optional(),
  lateFeePercentage: z
    .union([
      z
        .string()
        .refine((val) => val === "" || !isNaN(Number(val)), {
          message: "Must be a valid number",
        })
        .transform((val) => (val === "" ? 0 : Number(val))),
      z.number(),
    ])
    .refine((val) => val >= 0 && val <= 100, {
      message: "Late fee percentage must be between 0-100",
    })
    .optional(),
  acceptedPaymentMethod: z.nativeEnum(PaymentMethodEnum, {
    error: "Payment method is required",
  }),
  processingFeePayer: z.enum(["landlord", "tenant"]).optional(),
  // Yearly leases send annualRentAmount; rentAmount is then annual / 12 (set by the form)
  paymentFrequency: z.enum(["monthly", "annual"]).optional(),
  annualRentAmount: z
    .union([z.string().transform((val) => Number(val)), z.number()])
    .optional(),
  paymentInstructions: z
    .string()
    .max(1000, "Payment instructions cannot exceed 1000 characters")
    .optional(),
  facility: z
    .object({
      enabled: z.boolean(),
      overrides: z
        .array(
          z.object({
            itemKey: z.string().min(1),
            amountInCents: z.number().int().min(0, "Amount cannot be negative"),
          })
        )
        .optional(),
    })
    .optional(),
});

const leaseDurationSchema = z.object({
  startDate: z.union([z.date(), z.string().min(1, "Start date is required")]),
  endDate: z.union([z.date(), z.string().min(1, "End date is required")]),
  moveInDate: z.union([z.date(), z.string()]).optional(),
});

const coTenantSchema = z.object({
  name: z.string().min(2, "Co-tenant name must be at least 2 characters"),
  email: z.string().email("Invalid email format"),
  phone: z.string().min(10, "Phone number must be at least 10 characters"),
  occupation: z.string().optional(),
});

const petPolicySchema = z.object({
  allowed: z.boolean().default(false),
  types: z.array(z.string()).optional(),
  maxPets: z
    .union([
      z
        .string()
        .refine((val) => val === "" || !isNaN(Number(val)), {
          message: "Must be a valid number",
        })
        .transform((val) => (val === "" ? 0 : Number(val))),
      z.number(),
    ])
    .refine((val) => val >= 0, {
      message: "Max pets must be non-negative",
    })
    .optional(),
  deposit: z
    .union([
      z
        .string()
        .refine((val) => val === "" || !isNaN(Number(val)), {
          message: "Must be a valid number",
        })
        .transform((val) => (val === "" ? 0 : Number(val))),
      z.number(),
    ])
    .refine((val) => val >= 0, {
      message: "Pet deposit must be non-negative",
    })
    .optional(),
  monthlyFee: z
    .union([
      z
        .string()
        .refine((val) => val === "" || !isNaN(Number(val)), {
          message: "Must be a valid number",
        })
        .transform((val) => (val === "" ? 0 : Number(val))),
      z.number(),
    ])
    .refine((val) => val >= 0, {
      message: "Pet monthly fee must be non-negative",
    })
    .optional(),
});

const renewalOptionsSchema = z
  .object({
    autoRenew: z.boolean().default(false),
    noticePeriodDays: z
      .union([
        z
          .string()
          .refine((val) => val === "" || !isNaN(Number(val)), {
            message: "Must be a valid number",
          })
          .transform((val) => (val === "" ? 0 : Number(val))),
        z.number(),
      ])
      .refine((val) => val === 0 || (val >= 1 && val <= 365), {
        message: "Notice period must be between 1-365 days",
      })
      .optional(),
    renewalTermMonths: z
      .union([
        z
          .string()
          .refine((val) => val === "" || !isNaN(Number(val)), {
            message: "Must be a valid number",
          })
          .transform((val) => (val === "" ? 0 : Number(val))),
        z.number(),
      ])
      .refine((val) => val === 0 || (val >= 1 && val <= 60), {
        message: "Renewal term must be between 1-60 months",
      })
      .optional(),
    daysBeforeExpiryToGenerateRenewal: z
      .union([
        z
          .string()
          .refine((val) => val === "" || !isNaN(Number(val)), {
            message: "Must be a valid number",
          })
          .transform((val) => (val === "" ? 0 : Number(val))),
        z.number(),
      ])
      .refine((val) => val === 0 || (val >= 1 && val <= 365), {
        message: "Must be between 1-365 days",
      })
      .optional(),
    daysBeforeExpiryToAutoSendSignature: z
      .union([
        z
          .string()
          .refine((val) => val === "" || !isNaN(Number(val)), {
            message: "Must be a valid number",
          })
          .transform((val) => (val === "" ? 0 : Number(val))),
        z.number(),
      ])
      .refine((val) => val === 0 || (val >= 1 && val <= 365), {
        message: "Must be between 1-365 days",
      })
      .optional(),
    autoApproveRenewal: z.boolean().optional().default(false),
  })
  .refine(
    (data) => {
      // Only validate if both fields have values
      if (
        data.daysBeforeExpiryToAutoSendSignature &&
        data.daysBeforeExpiryToGenerateRenewal &&
        data.daysBeforeExpiryToAutoSendSignature > 0 &&
        data.daysBeforeExpiryToGenerateRenewal > 0
      ) {
        return (
          data.daysBeforeExpiryToAutoSendSignature <=
          data.daysBeforeExpiryToGenerateRenewal
        );
      }
      return true;
    },
    {
      message:
        "Auto-send signature days must be less than or equal to renewal generation days",
      path: ["daysBeforeExpiryToAutoSendSignature"],
    }
  );

const tenantInfoSchema = z.object({
  uid: z.string().optional(),
  email: z
    .string()
    .email("Invalid email format")
    .optional()
    .or(z.literal(""))
    .or(z.undefined()),
  firstName: z.string().optional().or(z.literal("")),
  lastName: z.string().optional().or(z.literal("")),
});

const internalNoteSchema = z.object({
  note: z.string().min(1, "Note text cannot be empty"),
  html: z.string().min(1, "Note HTML cannot be empty"),
  author: z.string(),
  authorId: z.string(),
  timestamp: z.string(),
});

export const leaseSchema = z
  .object({
    property: leasePropertySchema,
    tenantInfo: tenantInfoSchema,
    duration: leaseDurationSchema,
    fees: leaseFeesSchema,
    type: z.nativeEnum(LeaseTypeEnum, {
      error: "Lease type is required",
    }),
    signingMethod: z.nativeEnum(SigningMethodEnum, {
      error: "Signing method is required",
    }),
    utilitiesIncluded: z.array(z.nativeEnum(UtilityEnum)).optional(),
    coTenants: z.array(coTenantSchema).optional(),
    petPolicy: petPolicySchema.optional(),
    renewalOptions: renewalOptionsSchema.optional(),
    internalNotes: z
      .union([z.string(), z.array(internalNoteSchema)])
      .optional(),
    leaseDocument: z.array(z.any()).optional(),
    includeManagementFee: z.boolean().optional(),
    includeParkingInfo: z.boolean().optional(),
    generateFirstPaymentOnActivation: z.boolean().optional(),
    autoScheduleInspection: z
      .object({
        moveIn: z.boolean().optional(),
        moveOut: z.boolean().optional(),
      })
      .optional(),
  })
  .refine(
    (data) => {
      // Either tenant uid OR (email + firstName + lastName) is required
      const hasId = data.tenantInfo.uid && data.tenantInfo.uid.trim() !== "";
      const hasEmail =
        data.tenantInfo.email && data.tenantInfo.email.trim() !== "";
      const hasFirstName =
        data.tenantInfo.firstName && data.tenantInfo.firstName.trim() !== "";
      const hasLastName =
        data.tenantInfo.lastName && data.tenantInfo.lastName.trim() !== "";

      return hasId || (hasEmail && hasFirstName && hasLastName);
    },
    {
      message:
        "Either select an existing tenant OR provide email, first name, and last name to invite a new tenant",
      path: ["tenantInfo"],
    }
  )
  .refine(
    (data) => {
      // If email is provided without ID, firstName and lastName must be provided
      const hasEmail =
        data.tenantInfo.email && data.tenantInfo.email.trim() !== "";
      const hasId = data.tenantInfo.uid && data.tenantInfo.uid.trim() !== "";
      const hasFirstName =
        data.tenantInfo.firstName && data.tenantInfo.firstName.trim() !== "";
      const hasLastName =
        data.tenantInfo.lastName && data.tenantInfo.lastName.trim() !== "";

      if (hasEmail && !hasId) {
        return hasFirstName && hasLastName;
      }
      return true;
    },
    {
      message:
        "First name and last name are required when inviting a new tenant",
      path: ["tenantInfo", "firstName"],
    }
  )
  .refine(
    // Compare calendar days: new Date("YYYY-MM-DD") is UTC midnight, which west of UTC
    // falls on the previous evening and made today count as the past.
    (data) => toDateInputString(data.duration.startDate) >= toDateInputString(),
    {
      message: "Start date cannot be in the past",
      path: ["duration", "startDate"],
    }
  )
  .refine(
    (data) => {
      if (data.fees.paymentFrequency === "annual") {
        const start = toDateInputString(data.duration.startDate);
        return (
          toDateInputString(data.duration.endDate) >=
          annualLeaseMinimumEndDate(start)
        );
      }
      const start = new Date(data.duration.startDate);
      const end = new Date(data.duration.endDate);
      if (data.type === "month_to_month") {
        const min = new Date(start);
        min.setMonth(min.getMonth() + 1);
        return end >= min;
      }
      // fixed_term: minimum 90 days
      const min = new Date(start);
      min.setDate(min.getDate() + 90);
      return end >= min;
    },
    {
      message:
        "Leases paid yearly run at least 12 months, fixed-term at least 90 days and month-to-month at least 1 month",
      path: ["duration", "endDate"],
    }
  )
  .refine(
    (data) =>
      data.fees.paymentFrequency !== "annual" || data.type !== "month_to_month",
    {
      message: "Leases paid yearly must be fixed-term",
      path: ["type"],
    }
  )
  .refine(
    (data) => {
      if (!data.duration.moveInDate) return true;
      const start = new Date(data.duration.startDate);
      const moveIn = new Date(data.duration.moveInDate);
      return moveIn >= start;
    },
    {
      message: "Move-in date cannot be before the lease start date",
      path: ["duration", "moveInDate"],
    }
  )
  .refine(
    (data) => {
      // Properties with units must have a unit selected
      if (data.property.hasUnits) {
        return data.property.puid && data.property.puid.trim() !== "";
      }
      return true;
    },
    {
      message: "Unit selection is required for this property",
      path: ["property", "puid"],
    }
  )
  .refine(
    (data) => {
      // If late fee type is "fixed", late fee amount must be > 0
      if (data.fees.lateFeeType === "fixed") {
        return data.fees.lateFeeAmount && data.fees.lateFeeAmount > 0;
      }
      return true;
    },
    {
      message: "Late fee amount is required when late fee type is Fixed",
      path: ["fees", "lateFeeAmount"],
    }
  )
  .refine(
    (data) => {
      // If late fee type is "percentage", late fee percentage must be > 0
      if (data.fees.lateFeeType === "percentage") {
        return data.fees.lateFeePercentage && data.fees.lateFeePercentage > 0;
      }
      return true;
    },
    {
      message:
        "Late fee percentage is required when late fee type is Percentage",
      path: ["fees", "lateFeePercentage"],
    }
  )
  .refine(
    (data) => {
      // If late fee type is selected, late fee days must be > 0
      if (data.fees.lateFeeType) {
        return data.fees.lateFeeDays && data.fees.lateFeeDays > 0;
      }
      return true;
    },
    {
      message:
        "Late fee grace period (days) is required when late fee type is selected",
      path: ["fees", "lateFeeDays"],
    }
  )
  .refine(
    (data) =>
      data.fees.paymentFrequency !== "annual" ||
      Number(data.fees.annualRentAmount) > 0,
    {
      message: "Annual rent must be a positive number",
      path: ["fees", "annualRentAmount"],
    }
  )
  .refine(
    (data) =>
      data.fees.paymentFrequency !== "annual" ||
      data.fees.lateFeeType !== "percentage",
    {
      message: "Leases paid yearly can only use a fixed late fee",
      path: ["fees", "lateFeeType"],
    }
  );

// Renewal-specific schemas (relaxed validation for pre-filled fields)
export const leaseRenewalTenantSchema = z.object({
  id: z.string().min(1, "Tenant is required"), // Only validate tenant ID exists
  email: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

// Lease renewal schema — restricted to fields editable during renewal.
// Only admins/superadmins can submit; backend enforces the same field subset.
export const leaseRenewalSchema = z
  .object({
    duration: leaseDurationSchema,
    fees: z
      .object({
        rentAmount: z
          .union([
            z.number().positive("Monthly rent must be a positive number"),
            z
              .string()
              .min(1, "Monthly rent is required")
              .transform(Number)
              .refine(
                (v) => !isNaN(v) && v > 0,
                "Monthly rent must be a positive number"
              ),
          ])
          .optional(),
        lateFeeType: z.enum(["fixed", "percentage"]).optional(),
        lateFeeAmount: z.number().min(0).optional(),
        lateFeePercentage: z.number().min(0).max(100).optional(),
        lateFeeDays: z.number().int().min(0).optional(),
      })
      .optional(),
    petPolicy: z
      .object({
        deposit: z.number().min(0).optional(),
        monthlyFee: z.number().min(0).optional(),
      })
      .optional(),
  })
  .refine(
    (data) => {
      const start = new Date(data.duration.startDate);
      const end = new Date(data.duration.endDate);
      return end > start;
    },
    {
      message: "End date must be after start date",
      path: ["duration", "endDate"],
    }
  )
  .refine(
    (data) => {
      if (data.fees?.lateFeeType === "fixed") {
        return data.fees.lateFeeAmount && data.fees.lateFeeAmount > 0;
      }
      return true;
    },
    {
      message: "Late fee amount is required when late fee type is Fixed",
      path: ["fees", "lateFeeAmount"],
    }
  )
  .refine(
    (data) => {
      if (data.fees?.lateFeeType === "percentage") {
        return data.fees.lateFeePercentage && data.fees.lateFeePercentage > 0;
      }
      return true;
    },
    {
      message:
        "Late fee percentage is required when late fee type is Percentage",
      path: ["fees", "lateFeePercentage"],
    }
  )
  .refine(
    (data) => {
      if (data.fees?.lateFeeType) {
        return data.fees.lateFeeDays && data.fees.lateFeeDays > 0;
      }
      return true;
    },
    {
      message:
        "Late fee grace period (days) is required when late fee type is selected",
      path: ["fees", "lateFeeDays"],
    }
  );

export const leaseTabFields = {
  property: ["property.pid", "property.puid", "property.propertyType"],
  tenant: [
    "tenantInfo.uid",
    "tenantInfo.email",
    "tenantInfo.firstName",
    "tenantInfo.lastName",
  ],
  leaseTerms: [
    "type",
    "fees.paymentFrequency",
    "templateType",
    "duration.startDate",
    "duration.endDate",
    "duration.moveInDate",
  ],
  financial: [
    "fees.rentAmount",
    "fees.annualRentAmount",
    "fees.paymentInstructions",
    "fees.securityDeposit",
    "fees.rentDueDay",
    "fees.currency",
    "fees.acceptedPaymentMethod",
    "fees.processingFeePayer",
    "fees.lateFeeAmount",
    "fees.lateFeeDays",
    "fees.lateFeeType",
    "generateFirstPaymentOnActivation",
  ],
  signature: ["signingMethod"],
  renewalOptions: [
    "renewalOptions.autoRenew",
    "renewalOptions.noticePeriodDays",
    "renewalOptions.renewalTermMonths",
    "renewalOptions.daysBeforeExpiryToGenerateRenewal",
    "renewalOptions.daysBeforeExpiryToAutoSendSignature",
    "renewalOptions.autoApproveRenewal",
  ],
  additional: [
    "utilitiesIncluded",
    "petPolicy",
    "internalNotes",
    "includeManagementFee",
    "includeParkingInfo",
    "autoScheduleInspection",
  ],
  cotenants: ["coTenants"],
  documents: ["leaseDocument"],
};

export type LeaseTabId = keyof typeof leaseTabFields;

/**
 * The form tab a validation issue belongs to, from its dotted path (e.g.
 * "duration.endDate" → leaseTerms, "tenantInfo" → tenant). Exact and nested paths match
 * first, then the top-level key, so object-level issues land on their tab too.
 */
export const getLeaseTabForPath = (path: string): LeaseTabId | null => {
  const entries = Object.entries(leaseTabFields) as [LeaseTabId, string[]][];
  for (const [tabId, fields] of entries) {
    if (
      fields.some(
        (field) =>
          path === field ||
          path.startsWith(`${field}.`) ||
          field.startsWith(`${path}.`)
      )
    ) {
      return tabId;
    }
  }
  const topLevel = path.split(".")[0];
  for (const [tabId, fields] of entries) {
    if (fields.some((field) => field.split(".")[0] === topLevel)) return tabId;
  }
  return null;
};

// Mirrors the API's TerminateLeaseSchema limits for terminationReason
export const TERMINATION_REASON_MIN_LENGTH = 10;
export const TERMINATION_REASON_MAX_LENGTH = 500;

/** Messages are keys under leases.modals.terminateErrors. */
export const buildTerminateLeaseSchema = ({
  leaseStartDate,
  leaseEndDate,
  maxRefund,
}: {
  leaseStartDate: string;
  leaseEndDate: string;
  maxRefund: number;
}) =>
  z.object({
    terminationDate: z
      .string()
      .refine((value) => !!value, "dateRequired")
      .refine((value) => {
        if (!value) return true;
        const date = new Date(value);
        return (
          date >= new Date(leaseStartDate) && date <= new Date(leaseEndDate)
        );
      }, "dateOutOfRange"),
    reasonCode: z.enum(TERMINATION_REASON_CODES),
    reason: z
      .string()
      .trim()
      .refine((value) => value.length > 0, "reasonRequired")
      .refine(
        (value) => !value || value.length >= TERMINATION_REASON_MIN_LENGTH,
        "reasonTooShort"
      )
      .refine(
        (value) => value.length <= TERMINATION_REASON_MAX_LENGTH,
        "reasonTooLong"
      ),
    showRefund: z.boolean(),
    refundAmount: z
      .string()
      .refine((value) => !value || parseFloat(value) >= 0, "refundNegative")
      .refine(
        (value) => !value || parseFloat(value) <= maxRefund,
        "refundExceedsDeposit"
      ),
    notes: z.string(),
  });

export type TerminateLeaseFormValues = z.infer<
  ReturnType<typeof buildTerminateLeaseSchema>
>;

// Mirrors the API's manual activation upload and field limits
export const MANUAL_ACTIVATION_NOTES_MAX_LENGTH = 500;
export const SIGNED_DOCUMENT_MAX_SIZE_MB = 20;
const SIGNED_DOCUMENT_MAX_BYTES = SIGNED_DOCUMENT_MAX_SIZE_MB * 1024 * 1024;

const isPdf = (file: File) =>
  file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

/** Messages are keys under leases.modals.manualActivation.errors. `today` is YYYY-MM-DD. */
export const buildManualActivationSchema = (today: string) =>
  z.object({
    signedDate: z
      .string()
      .refine((value) => !!value, "signedDateRequired")
      .refine((value) => !value || value <= today, "signedDateInFuture"),
    moveInDate: z.string(),
    signedDocument: z
      .custom<File | null>()
      .refine((file) => file instanceof File, "documentRequired")
      .refine((file) => !file || isPdf(file), "documentNotPdf")
      .refine(
        (file) => !file || file.size <= SIGNED_DOCUMENT_MAX_BYTES,
        "documentTooLarge"
      ),
    notes: z.string().max(MANUAL_ACTIVATION_NOTES_MAX_LENGTH, "notesTooLong"),
  });

// The refinement narrows signedDocument to File; the form starts with no file chosen
export type ManualActivationFormValues = Omit<
  z.infer<ReturnType<typeof buildManualActivationSchema>>,
  "signedDocument"
> & { signedDocument: File | null };

// Mirrors the API's renewal decision rejectionReason limits
export const RENEWAL_REJECTION_REASON_MIN_LENGTH = 10;
export const RENEWAL_REJECTION_REASON_MAX_LENGTH = 1000;

/** Validated only when rejecting. Messages are keys under leases.modals.renewalReview.errors. */
export const renewalRejectionSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .refine((value) => value.length > 0, "reasonRequired")
    .refine(
      (value) => !value || value.length >= RENEWAL_REJECTION_REASON_MIN_LENGTH,
      "reasonTooShort"
    )
    .refine(
      (value) => value.length <= RENEWAL_REJECTION_REASON_MAX_LENGTH,
      "reasonTooLong"
    ),
});

export type RenewalRejectionFormValues = z.infer<typeof renewalRejectionSchema>;
