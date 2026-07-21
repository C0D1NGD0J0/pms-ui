import { z } from "zod";

// Personal Information Schema
const personalInfoSchema = z.object({
  firstName: z
    .string()
    .min(1, "First name is required")
    .max(50, "First name is too long"),
  lastName: z
    .string()
    .min(1, "Last name is required")
    .max(50, "Last name is too long"),
  displayName: z
    .string()
    .min(1, "Display name is required")
    .max(100, "Display name is too long"),
  email: z.string().email("Invalid email format"),
  location: z.string().optional(),
  dob: z.date().nullable().optional(),
  avatar: z
    .object({
      url: z.string().optional().or(z.literal("")),
      filename: z.string().optional(),
      key: z.string().optional(),
      file: z.instanceof(File).optional(),
    })
    .optional(),
  phoneNumber: z
    .string()
    .regex(/^\+?[\d\s\-\(\)]+$/, "Invalid phone number format")
    .min(10, "Phone number is too short")
    .max(20, "Phone number is too long")
    .optional()
    .or(z.literal("")),
  bio: z.string().max(500, "Bio is too long").optional(),
  headline: z.string().max(100, "Headline is too long").optional(),
});

// Settings Schema
const settingsSchema = z.object({
  theme: z.enum(["light", "dark"]).default("light"),
  loginType: z.enum(["otp", "password"]).default("password"),
  timeZone: z.string().default("UTC"),
  lang: z.string().default("en"),
  notifications: z
    .object({
      messages: z.boolean().default(false),
      comments: z.boolean().default(false),
      announcements: z.boolean().default(false),
      pushNotifications: z.boolean().default(false),
    })
    .default({
      messages: false,
      comments: false,
      announcements: false,
      pushNotifications: false,
    }),
  gdprSettings: z
    .object({
      dataRetentionPolicy: z
        .enum(["standard", "extended", "minimal"])
        .default("standard"),
      dataProcessingConsent: z.boolean().default(false),
    })
    .default({
      dataRetentionPolicy: "standard",
      dataProcessingConsent: false,
    }),
});

// Documents Schema
const documentSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Document name is required"),
  type: z.enum([
    "passport",
    "id_card",
    "drivers_license",
    "birth_certificate",
    "social_security",
    "tax_document",
    "employment_verification",
    "other",
  ]),
  file: z.instanceof(File).optional(),
  url: z.string().optional(),
  filename: z.string().optional(),
  key: z.string().optional(),
  uploadedAt: z.date().optional(),
  expiryDate: z.date().nullable().optional(),
  status: z
    .enum(["valid", "expiring", "expired", "uploaded", "pending"])
    .default("pending"),
});

const documentsSchema = z.object({
  items: z.array(documentSchema).default([]).optional(),
});

// Employee Information Schema
const employeeInfoSchema = z.object({
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  reportsTo: z.string().optional(),
  employeeId: z.string().optional(),
  startDate: z.date().nullable().optional(),
  permissions: z.array(z.string()).default([]),
});

// Policies Schema
const policiesSchema = z.object({
  tos: z
    .object({
      accepted: z.boolean().default(false),
    })
    .default({ accepted: false }),
  marketing: z
    .object({
      accepted: z.boolean().default(false),
    })
    .default({ accepted: false }),
});

// Vendor Information Schema (metadata only — used in shared profile form)
const vendorInfoSchema = z.object({
  vendorId: z.string().optional(),
  linkedVendorUid: z.string().optional(),
  isLinkedAccount: z.boolean().default(false),
});

// Vendor Edit Schema — full vendor business data for the dedicated edit form
const vendorContactPersonSchema = z.object({
  name: z.string().max(100).optional().or(z.literal("")),
  jobTitle: z.string().max(100).optional().or(z.literal("")),
  email: z
    .string()
    .email("Invalid email format")
    .max(255)
    .optional()
    .or(z.literal("")),
  phone: z.string().max(20).optional().or(z.literal("")),
  department: z.string().max(100).optional().or(z.literal("")),
});

const vendorServicesOfferedSchema = z.object({
  plumbing: z.boolean().default(false),
  electrical: z.boolean().default(false),
  hvac: z.boolean().default(false),
  carpentry: z.boolean().default(false),
  painting: z.boolean().default(false),
  landscaping: z.boolean().default(false),
  cleaning: z.boolean().default(false),
  roofing: z.boolean().default(false),
  security: z.boolean().default(false),
  pestControl: z.boolean().default(false),
  applianceRepair: z.boolean().default(false),
  maintenance: z.boolean().default(false),
  other: z.boolean().default(false),
});

const vendorInsuranceInfoSchema = z.object({
  provider: z.string().max(200).optional().or(z.literal("")),
  policyNumber: z.string().max(50).optional().or(z.literal("")),
  expirationDate: z.string().nullable().optional(),
  coverageAmount: z.number().min(0).optional(),
});

const vendorServiceAreasSchema = z.object({
  baseLocation: z.string().max(200).optional().or(z.literal("")),
  maxDistance: z.number().min(10).max(50).optional(),
});

const vendorAddressSchema = z.object({
  fullAddress: z.string().max(500).optional().or(z.literal("")),
  street: z.string().max(200).optional().or(z.literal("")),
  streetNumber: z.string().optional().or(z.literal("")),
  unitNumber: z.string().optional().or(z.literal("")),
  city: z.string().max(100).optional().or(z.literal("")),
  state: z.string().max(100).optional().or(z.literal("")),
  country: z.string().max(100).optional().or(z.literal("")),
  postCode: z.string().max(20).optional().or(z.literal("")),
});

export const vendorEditSchema = z.object({
  personalInfo: z.object({
    firstName: z.string().min(1, "First name is required").max(50),
    lastName: z.string().min(1, "Last name is required").max(50),
    email: z.string().email("Invalid email format"),
    phoneNumber: z.string().max(20).optional().or(z.literal("")),
  }),
  companyName: z.string().min(1, "Company name is required").max(200),
  businessType: z.string().max(200).optional().or(z.literal("")),
  yearsInBusiness: z.number().min(0).max(100).optional(),
  registrationNumber: z.string().max(50).optional().or(z.literal("")),
  taxId: z.string().max(50).optional().or(z.literal("")),
  address: vendorAddressSchema.optional(),
  contactPerson: vendorContactPersonSchema.optional(),
  servicesOffered: vendorServicesOfferedSchema.optional(),
  serviceAreas: vendorServiceAreasSchema.optional(),
  insuranceInfo: vendorInsuranceInfoSchema.optional(),
});

export type VendorEditFormValues = z.infer<typeof vendorEditSchema>;

export const defaultVendorEditValues: VendorEditFormValues = {
  personalInfo: { firstName: "", lastName: "", email: "", phoneNumber: "" },
  companyName: "",
  businessType: "",
  yearsInBusiness: 0,
  registrationNumber: "",
  taxId: "",
  address: {
    fullAddress: "",
    street: "",
    streetNumber: "",
    unitNumber: "",
    city: "",
    state: "",
    country: "",
    postCode: "",
  },
  contactPerson: {
    name: "",
    jobTitle: "",
    email: "",
    phone: "",
    department: "",
  },
  servicesOffered: {
    plumbing: false,
    electrical: false,
    hvac: false,
    carpentry: false,
    painting: false,
    landscaping: false,
    cleaning: false,
    roofing: false,
    security: false,
    pestControl: false,
    applianceRepair: false,
    maintenance: false,
    other: false,
  },
  serviceAreas: { baseLocation: "", maxDistance: 25 },
  insuranceInfo: {
    provider: "",
    policyNumber: "",
    expirationDate: null,
    coverageAmount: 0,
  },
};

// Main Profile Schema
export const profileSchema = z.object({
  personalInfo: personalInfoSchema,
  settings: settingsSchema,
  documents: documentsSchema,
  employeeInfo: employeeInfoSchema,
  vendorInfo: vendorInfoSchema,
  policies: policiesSchema,
});

// Export individual schemas for specific use cases
export const personalInfoValidation = personalInfoSchema;
export const settingsValidation = settingsSchema;
export const documentsValidation = documentsSchema;
export const documentValidation = documentSchema;
export const employeeInfoValidation = employeeInfoSchema;
export const vendorInfoValidation = vendorInfoSchema;

// TypeScript types derived from schemas
export type PersonalInfoFormValues = z.infer<typeof personalInfoSchema>;
export type SettingsFormValues = z.infer<typeof settingsSchema>;
export type DocumentFormValues = z.infer<typeof documentSchema>;
export type DocumentsFormValues = z.infer<typeof documentsSchema>;
export type EmployeeInfoFormValues = z.infer<typeof employeeInfoSchema>;
export type VendorInfoFormValues = z.infer<typeof vendorInfoSchema>;
export type PoliciesFormValues = z.infer<typeof policiesSchema>;
export type ProfileFormValues = z.infer<typeof profileSchema>;
// Default values for form initialization
export const defaultProfileValues: ProfileFormValues = {
  personalInfo: {
    firstName: "",
    lastName: "",
    displayName: "",
    location: "",
    dob: null,
    avatar: {
      url: "",
      filename: "",
      key: "",
      file: undefined,
    },
    phoneNumber: "",
    bio: "",
    email: "",
    headline: "",
  },
  settings: {
    theme: "light",
    loginType: "password",
    notifications: {
      messages: false,
      comments: false,
      announcements: false,
      pushNotifications: false,
    },
    gdprSettings: {
      dataRetentionPolicy: "standard",
      dataProcessingConsent: false,
    },
    timeZone: "",
    lang: "en",
  },
  documents: {
    items: [],
  },
  employeeInfo: {
    jobTitle: "",
    department: "",
    reportsTo: "",
    employeeId: "",
    startDate: null,
    permissions: [],
  },
  vendorInfo: {
    vendorId: "",
    linkedVendorUid: "",
    isLinkedAccount: false,
  },
  policies: {
    tos: { accepted: false },
    marketing: { accepted: false },
  },
};

// Tab field mapping for validation
export const profileTabFields = {
  personal: [
    "personalInfo.firstName",
    "personalInfo.lastName",
    "personalInfo.displayName",
    "personalInfo.email",
    "personalInfo.location",
    "personalInfo.dob",
    "personalInfo.phoneNumber",
    "personalInfo.bio",
    "personalInfo.headline",
    "personalInfo.avatar",
  ],
  settings: [
    "settings.theme",
    "settings.loginType",
    "settings.timeZone",
    "settings.lang",
    "settings.notifications.messages",
    "settings.notifications.comments",
    "settings.notifications.announcements",
    "settings.gdprSettings.dataRetentionPolicy",
    "settings.gdprSettings.dataProcessingConsent",
    "policies.tos.accepted",
    "policies.marketing.accepted",
  ],
  documents: ["documents.items"],
  security: [], // Security settings handled separately
} as const;
