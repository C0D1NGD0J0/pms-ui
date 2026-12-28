import { z } from "zod";
import {
  type FacilityBillingFrequency,
  FACILITY_CATEGORY_KINDS,
  type FacilityItemKind,
  type FacilityCategory,
} from "@interfaces/facility.interface";

// Messages are `facility` translation keys; the modal translates them when shown

// Mirror pms-api FacilityValidation.adjustment
export const FACILITY_MAX_ADJUSTMENT_IN_CENTS = 10_000_000_000;
export const FACILITY_ADJUSTMENT_REASON_LENGTH = { min: 3, max: 500 };

const facilityItemSchema = z
  .object({
    key: z.string().optional(),
    name: z.string().trim().min(1, "settings.errors.nameRequired"),
    category: z.string().min(1) as z.ZodType<FacilityCategory>,
    kind: z.string().min(1) as z.ZodType<FacilityItemKind>,
    amount: z
      .number({ error: "settings.errors.amountInvalid" })
      .min(0, "settings.errors.amountInvalid"),
    unitLabel: z.string().trim(),
    rate: z.number({ error: "settings.errors.rateInvalid" }),
  })
  .superRefine((item, ctx) => {
    const allowedKinds = FACILITY_CATEGORY_KINDS[item.category];
    if (allowedKinds && !allowedKinds.includes(item.kind)) {
      ctx.addIssue({
        code: "custom",
        path: ["kind"],
        message: "settings.errors.kindNotAllowed",
      });
    }
    if (item.kind !== "metered") return;
    if (!item.unitLabel) {
      ctx.addIssue({
        code: "custom",
        path: ["unitLabel"],
        message: "settings.errors.unitLabelRequired",
      });
    }
    if (!(item.rate > 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["rate"],
        message: "settings.errors.rateInvalid",
      });
    }
  });

export const facilitySettingsSchema = z.object({
  billingFrequency: z.string().min(1) as z.ZodType<FacilityBillingFrequency>,
  lowBalanceThreshold: z
    .number({ error: "settings.errors.amountInvalid" })
    .min(0, "settings.errors.amountInvalid"),
  items: z.array(facilityItemSchema).min(1, "settings.errors.atLeastOne"),
});

export type FacilitySettingsFormValues = z.infer<typeof facilitySettingsSchema>;
type FacilityItemFormValues = FacilitySettingsFormValues["items"][number];

export const emptyFacilityItem: FacilityItemFormValues = {
  name: "",
  category: "cleaning",
  kind: "fixed",
  amount: 0,
  unitLabel: "",
  rate: 0,
};

// Mirror pms-api FacilityValidation.ownerBilling
export const OWNER_PAYMENT_METHODS = [
  "bank-transfer",
  "auto-debit",
  "cash",
  "e-transfer",
  "check",
] as const;

export const ownerBillingSchema = z.object({
  enabled: z.boolean(),
  acceptedPaymentMethod: z.enum(OWNER_PAYMENT_METHODS),
  paymentInstructions: z
    .string()
    .trim()
    .max(1000, "owner.errors.instructionsTooLong"),
  // One row per property facility item; null keeps the property's amount
  overrides: z.array(
    z.object({
      itemKey: z.string(),
      name: z.string(),
      amount: z
        .number({ error: "settings.errors.amountInvalid" })
        .min(0, "settings.errors.amountInvalid")
        .nullable(),
    })
  ),
});

export type OwnerBillingFormValues = z.infer<typeof ownerBillingSchema>;
