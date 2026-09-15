import { z } from "zod";
import { validatePhoneNumber } from "@utils/helpers";
import { toDateInputString } from "@utils/dateFormatter";

export const AccountActivationSchema = z.object({
  token: z
    .string()
    .length(64, { message: "Verification code has been modified." })
    .regex(/^[a-zA-Z0-9_-]+$/, {
      message: "Invalid verification code pattern detected.",
    }),
  cuid: z
    .string()
    .refine(
      (val) =>
        val.length >= 10 && val.length <= 36 && /^[a-zA-Z0-9_-]+$/.test(val),
      { message: "Invalid customer ID format." }
    ),
  firstName: z
    .string({ message: "First name is required" })
    .min(1, { message: "First name is required" })
    .max(50, { message: "First name must be 50 characters or fewer" }),
  lastName: z
    .string({ message: "Last name is required" })
    .min(1, { message: "Last name is required" })
    .max(50, { message: "Last name must be 50 characters or fewer" }),
  consentDate: z
    .string({ message: "Today's date is required" })
    .refine((val) => val === toDateInputString(), {
      message: "Date must match today's date (YYYY-MM-DD)",
    }),
});

export const SignupSchema = z
  .object({
    firstName: z.string().min(2, { message: "First name is required" }),
    lastName: z.string().min(2, { message: "Last name is required" }),
    email: z.string().email({ message: "Invalid email address" }),
    password: z
      .string()
      .min(8, { message: "Password must be at least 8 characters" })
      .max(15, { message: "Password must be less than 15 characters" })
      .regex(/^(?=.*[A-Z])(?=.*\d)/, {
        message: "Must contain at least one uppercase letter and one number",
      }),
    cpassword: z.string(),
    location: z.string().min(3, { message: "Location is required" }),
    accountType: z.object({
      planId: z.string().min(1, { message: "Plan is required" }).optional(),
      isEnterpriseAccount: z.boolean(),
      lookUpKey: z.string().optional(),
      category: z.enum(["individual", "business"]),
      planName: z.enum(["essential", "growth", "portfolio", "enterprise"]),
      billingInterval: z.enum(["monthly", "annual"]),
    }),
    displayName: z
      .string()
      .min(2, { message: "Display name is required" })
      .max(25, { message: "Display name must be at most 25 characters long" }),
    companyProfile: z
      .object({
        tradingName: z.string(),
        legalEntityName: z.string(),
        website: z.string(),
        companyEmail: z.string(),
        companyPhone: z.string(),
        companyAddress: z.string(),
      })
      .partial()
      .optional(),
    phoneNumber: z
      .string()
      .min(9, { message: "Phone number is required" })
      .max(15, { message: "Phone number is too long" })
      .refine(
        validatePhoneNumber,
        "Please specify a valid phone number (include the international prefix)."
      ),
    termsAccepted: z.literal(true, {
      errorMap: () => ({ message: "You must accept the Terms of Service" }),
    }),
    dataProcessingConsent: z.literal(true, {
      errorMap: () => ({
        message: "You must consent to data processing to create an account",
      }),
    }),
  })
  .refine((data) => data.password === data.cpassword, {
    message: "Passwords don't match",
    path: ["cpassword"],
  })
  .superRefine((data, ctx) => {
    // Only validate companyProfile if accountType is corporate/enterprise
    if (data.accountType.isEnterpriseAccount) {
      // Validate tradingName
      if (
        !data.companyProfile?.tradingName ||
        data.companyProfile.tradingName.length < 2
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Trading name is required",
          path: ["companyProfile", "tradingName"],
        });
      }

      // Validate legalEntityName
      if (
        !data.companyProfile?.legalEntityName ||
        data.companyProfile.legalEntityName.length < 2
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Legal entity name is required",
          path: ["companyProfile", "legalEntityName"],
        });
      }

      // Validate website
      if (
        data.companyProfile?.website &&
        !data.companyProfile.website.match(
          /^https?:\/\/[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(\/[a-zA-Z0-9-./?=&%]*)*$/
        )
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Invalid URL provided",
          path: ["companyProfile", "website"],
        });
      }

      // Validate companyEmail
      if (
        !data.companyProfile?.companyEmail ||
        !data.companyProfile.companyEmail.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Invalid email address",
          path: ["companyProfile", "companyEmail"],
        });
      }

      // Validate companyPhone
      if (
        !data.companyProfile?.companyPhone ||
        data.companyProfile.companyPhone.length < 9 ||
        data.companyProfile.companyPhone.length > 15 ||
        !validatePhoneNumber(data.companyProfile.companyPhone)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Please specify a valid phone number (include the international prefix).",
          path: ["companyProfile", "companyPhone"],
        });
      }

      // Validate companyAddress
      if (
        !data.companyProfile?.companyAddress ||
        data.companyProfile.companyAddress.length < 5
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Company address is required",
          path: ["companyProfile", "companyAddress"],
        });
      }
    }
  });

export const onboardingSchema = z
  .object({
    policies: z.object({
      tos: z.object({
        accepted: z.literal(true, {
          errorMap: () => ({ message: "You must accept the Terms of Service" }),
        }),
      }),
      privacy: z.object({
        accepted: z.literal(true, {
          errorMap: () => ({ message: "You must accept the Privacy Policy" }),
        }),
      }),
      marketing: z.object({ accepted: z.boolean() }),
    }),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(15, "Password must be at most 15 characters")
      .regex(
        /^(?=.*[A-Z])(?=.*\d)/,
        "Password must contain at least one uppercase letter and one number"
      )
      .optional()
      .or(z.literal("")),
    confirmPassword: z.string().optional().or(z.literal("")),
    lang: z.string().optional(),
    timeZone: z.string().optional(),
    location: z.string().min(2).max(100).optional().or(z.literal("")),
    vendorAddress: z
      .object({
        fullAddress: z
          .string()
          .min(5, "Address must be at least 5 characters")
          .max(200),
      })
      .optional(),
  })
  .refine((d) => !d.newPassword || d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type OnboardingFormValues = z.infer<typeof onboardingSchema>;

export const ForgotPasswordSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
});

export const ResetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, { message: "Password must be at least 8 characters" })
      .max(15, { message: "Password must be less than 15 characters" })
      .regex(/^(?=.*[A-Z])(?=.*\d)/, {
        message: "Must contain at least one uppercase letter and one number",
      }),
    cpassword: z.string(),
    token: z
      .string()
      .length(64, { message: "Invalid reset token in the url." }),
  })
  .refine((data) => data.password === data.cpassword, {
    message: "Passwords don't match",
    path: ["cpassword"],
  });

export const LoginSchema = z
  .object({
    email: z.string().email({ message: "Invalid email address" }),
    rememberMe: z.boolean().optional(),
    password: z
      .string()
      .min(6, { message: "Password must be at least 6 characters long" })
      .optional()
      .or(z.literal("")),
    otp: z
      .string()
      .length(6, { message: "Verification code must be 6 digits." })
      .optional()
      .or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    const hasPassword = data.password !== undefined && data.password !== "";
    const hasOtp = data.otp !== undefined && data.otp !== "";
    if (!hasPassword && !hasOtp) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Either password or verification code must be provided",
        path: ["password"],
      });
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Either password or verification code must be provided",
        path: ["otp"],
      });
    }
  });

export const ChangePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, { message: "Current password is required" }),
    newPassword: z
      .string()
      .min(8, { message: "Password must be at least 8 characters" })
      .max(15, { message: "Password must be less than 15 characters" })
      .regex(/^(?=.*[A-Z])(?=.*\d)/, {
        message: "Must contain at least one uppercase letter and one number",
      }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export type ChangePasswordFormValues = z.infer<typeof ChangePasswordSchema>;
