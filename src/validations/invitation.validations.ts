import { z } from "zod";
import { supervisorUidSchema } from "@validations/profile.validations";

// Helper function to transform form data before validation
// Translation keys (users.invitePage.owner.errors.*); the form translates them for display
export const OWNER_INVITE_ERRORS = {
  propertyRequired: "users.invitePage.owner.errors.propertyRequired",
  unitRequired: "users.invitePage.owner.errors.unitRequired",
};

export const sanitizeInvitationFormData = (data: any) => {
  const sanitized = { ...data };
  const emptyStringToUndefined = (value: any) => {
    if (value === "" || value === null) return undefined;
    return value;
  };
  const stringToDate = (value: any) => {
    if (typeof value === "string" && value.trim() !== "") {
      const date = new Date(value);
      return isNaN(date.getTime()) ? undefined : date;
    }
    return emptyStringToUndefined(value);
  };

  // Sanitize employeeInfo
  if (sanitized.employeeInfo) {
    if (sanitized.employeeInfo.startDate) {
      sanitized.employeeInfo.startDate = stringToDate(
        sanitized.employeeInfo.startDate
      );
    }

    Object.keys(sanitized.employeeInfo).forEach((key) => {
      if (key !== "startDate" && key !== "permissions") {
        sanitized.employeeInfo[key] = emptyStringToUndefined(
          sanitized.employeeInfo[key]
        );
      }
    });

    // Keep employeeInfo for staff roles even if mostly empty —
    // the superRefine enforces jobTitle (and department, for staff) for these roles.
    const isStaffRole = ["manager", "staff", "admin"].includes(sanitized.role);
    if (!isStaffRole) {
      const hasValidEmployeeData = Object.values(sanitized.employeeInfo).some(
        (value) =>
          value !== undefined &&
          value !== null &&
          value !== "" &&
          (Array.isArray(value) ? value.length > 0 : true)
      );
      if (!hasValidEmployeeData) {
        sanitized.employeeInfo = undefined;
      }
    }
  }

  if (sanitized.vendorInfo) {
    if (sanitized.vendorInfo.contactPerson) {
      Object.keys(sanitized.vendorInfo.contactPerson).forEach((key) => {
        sanitized.vendorInfo.contactPerson[key] = emptyStringToUndefined(
          sanitized.vendorInfo.contactPerson[key]
        );
      });

      // Remove contactPerson if it's empty
      const hasValidContactData = Object.values(
        sanitized.vendorInfo.contactPerson
      ).some((value) => value !== undefined && value !== null && value !== "");
      if (!hasValidContactData) {
        sanitized.vendorInfo.contactPerson = undefined;
      }
    }

    if (sanitized.vendorInfo.insuranceInfo) {
      if (sanitized.vendorInfo.insuranceInfo.expirationDate) {
        sanitized.vendorInfo.insuranceInfo.expirationDate = stringToDate(
          sanitized.vendorInfo.insuranceInfo.expirationDate
        );
      }

      Object.keys(sanitized.vendorInfo.insuranceInfo).forEach((key) => {
        if (
          key !== "hasInsurance" &&
          key !== "expirationDate" &&
          key !== "coverageAmount"
        ) {
          sanitized.vendorInfo.insuranceInfo[key] = emptyStringToUndefined(
            sanitized.vendorInfo.insuranceInfo[key]
          );
        }
      });
    }

    Object.keys(sanitized.vendorInfo).forEach((key) => {
      if (
        key !== "contactPerson" &&
        key !== "insuranceInfo" &&
        key !== "yearsInBusiness" &&
        key !== "servicesOffered" &&
        key !== "serviceAreas"
      ) {
        sanitized.vendorInfo[key] = emptyStringToUndefined(
          sanitized.vendorInfo[key]
        );
      }
    });

    const hasValidVendorData = Object.values(sanitized.vendorInfo).some(
      (value) =>
        value !== undefined &&
        value !== null &&
        value !== "" &&
        (typeof value === "object" && value !== null
          ? Object.keys(value).length > 0
          : true)
    );
    if (!hasValidVendorData) {
      sanitized.vendorInfo = undefined;
    }
  }

  // Sanitize tenantInfo
  if (sanitized.tenantInfo) {
    // Sanitize employerInfo
    if (sanitized.tenantInfo.employerInfo) {
      Object.keys(sanitized.tenantInfo.employerInfo).forEach((key) => {
        if (key !== "monthlyIncome") {
          sanitized.tenantInfo.employerInfo[key] = emptyStringToUndefined(
            sanitized.tenantInfo.employerInfo[key]
          );
        }
      });

      const hasValidEmployerData = Object.values(
        sanitized.tenantInfo.employerInfo
      ).some((value) => value !== undefined && value !== null && value !== "");
      if (!hasValidEmployerData) {
        sanitized.tenantInfo.employerInfo = undefined;
      }
    }

    // Sanitize emergencyContact
    if (sanitized.tenantInfo.emergencyContact) {
      Object.keys(sanitized.tenantInfo.emergencyContact).forEach((key) => {
        sanitized.tenantInfo.emergencyContact[key] = emptyStringToUndefined(
          sanitized.tenantInfo.emergencyContact[key]
        );
      });

      const hasValidEmergencyContact = Object.values(
        sanitized.tenantInfo.emergencyContact
      ).some((value) => value !== undefined && value !== null && value !== "");
      if (!hasValidEmergencyContact) {
        sanitized.tenantInfo.emergencyContact = undefined;
      }
    }

    if (sanitized.tenantInfo.propertyId === "") {
      sanitized.tenantInfo.propertyId = undefined;
    }
    if (sanitized.tenantInfo.unitId === "") {
      sanitized.tenantInfo.unitId = undefined;
    }

    const hasValidTenantData = Object.values(sanitized.tenantInfo).some(
      (value) =>
        value !== undefined &&
        value !== null &&
        (typeof value === "object" && value !== null
          ? Object.keys(value).length > 0
          : value !== "")
    );
    if (!hasValidTenantData) {
      sanitized.tenantInfo = undefined;
    }
  }

  // ownerInfo only travels with owner invites
  if (sanitized.role !== "owner") {
    sanitized.ownerInfo = undefined;
  }

  if (sanitized.personalInfo) {
    sanitized.personalInfo.phoneNumber = emptyStringToUndefined(
      sanitized.personalInfo.phoneNumber
    );
  }

  if (sanitized.metadata) {
    if (sanitized.metadata.inviteMessage) {
      sanitized.metadata.inviteMessage = emptyStringToUndefined(
        sanitized.metadata.inviteMessage
      );
    }

    const hasValidMetadata = Object.values(sanitized.metadata).some(
      (value) => value !== undefined && value !== null && value !== ""
    );
    if (!hasValidMetadata) {
      sanitized.metadata = undefined;
    }
  }

  return sanitized;
};

export const REPORTS_TO_REQUIRED_MESSAGE = "Select who this person reports to";

/**
 * An admin reports to the account owner, so their supervisor is required only
 * when the account has a super-admin to pick. Manager and staff are enforced
 * by invitationSchema.
 */
export const getAdminReportsToError = (
  values: { role?: string; employeeInfo?: { reportsTo?: string } },
  hasSuperAdmin: boolean
): string | undefined =>
  hasSuperAdmin && values.role === "admin" && !values.employeeInfo?.reportsTo
    ? REPORTS_TO_REQUIRED_MESSAGE
    : undefined;

export const invitationSchema = z
  .object({
    personalInfo: z.object({
      firstName: z.string().min(2, "First name must be at least 2 characters"),
      lastName: z.string().min(2, "Last name must be at least 2 characters"),
      phoneNumber: z
        .string()
        .regex(/^[\+]?[1-9][\d]{0,15}$/, "Please enter a valid phone number")
        .optional()
        .or(z.literal("")),
    }),
    inviteeEmail: z.string().email("Please enter a valid email address"),
    role: z.enum(
      [
        "manager",
        "vendor",
        "tenant",
        "owner",
        "staff",
        "admin",
        "landlord",
        "super-admin",
      ],
      {
        error: "Please select a role",
      }
    ),
    status: z
      .enum(["pending", "accepted", "expired", "revoked", "sent", "draft"], {
        error: "Invalid status value",
      })
      .optional()
      .default("pending"),
    metadata: z
      .object({
        inviteMessage: z
          .string()
          .max(500, "Message must be less than 500 characters")
          .optional(),
        attachments: z
          .record(
            z.string(),
            z
              .object({
                name: z.string(),
                size: z.number(),
                type: z.string(),
                url: z.string(),
              })
              .nullable()
          )
          .optional(),
      })
      .optional(),
    employeeInfo: z
      .object({
        jobTitle: z.string().optional(),
        department: z.string().optional(),
        permissions: z.array(z.string()).optional(),
        employeeId: z.string().optional(),
        reportsTo: supervisorUidSchema.optional(),
        startDate: z.date().optional(),
      })
      .optional(),
    vendorInfo: z
      .object({
        companyName: z.string().optional(),
        businessType: z.string().optional(),
        primaryService: z.string().optional(),
        taxId: z.string().optional(),
        registrationNumber: z.string().optional(),
        yearsInBusiness: z.number().min(0).max(100).optional(),
        servicesOffered: z.record(z.string(), z.boolean()).optional(),
        serviceAreas: z
          .object({
            maxDistance: z.union([
              z.literal(10),
              z.literal(15),
              z.literal(25),
              z.literal(50),
            ]),
          })
          .optional(),
        insuranceInfo: z
          .object({
            hasInsurance: z.boolean().default(false),
            provider: z.string().optional(),
            policyNumber: z.string().optional(),
            coverageAmount: z.number().min(0).optional(),
            expirationDate: z.date().optional(),
            documentUrl: z.string().url().optional(),
            documentName: z.string().optional(),
          })
          .optional(),
        contactPerson: z
          .object({
            name: z.string().optional(),
            jobTitle: z.string().optional(),
            email: z.string().email().optional(),
            phone: z.string().optional(),
            department: z.string().optional(),
          })
          .optional(),
      })
      .optional(),
    tenantInfo: z
      .object({
        employerInfo: z
          .object({
            companyName: z.string().optional(),
            position: z.string().optional(),
            monthlyIncome: z.number().min(0).optional(),
            companyRef: z.string().optional(),
            refContactEmail: z
              .string()
              .email("Please enter a valid email")
              .optional()
              .or(z.literal("")),
          })
          .optional(),
        emergencyContact: z
          .object({
            name: z.string().optional(),
            phone: z.string().optional(),
            relationship: z.string().optional(),
            email: z.string().email("Please enter a valid email").optional(),
          })
          .optional(),
        rentalReferences: z
          .array(
            z.object({
              landlordName: z.string().optional(),
              landlordEmail: z
                .string()
                .email("Please enter a valid email")
                .optional()
                .or(z.literal("")),
              landlordContact: z.string().optional(),
              durationMonths: z.number().min(1).max(120).optional(),
              reasonForLeaving: z.string().optional(),
              propertyAddress: z.string().optional(),
            })
          )
          .optional(),
        propertyId: z.string().min(8).optional(),
        unitId: z.string().min(8).optional(),
      })
      .optional(),
    // Owner invites: the unit they own (pid + puid) and whether to start facility billing
    ownerInfo: z
      .object({
        propertyId: z.string(),
        unitId: z.string(),
        enableFacilityBilling: z.boolean().optional(),
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    // An owner is invited for one unit they own in a building this account manages
    if (data.role === "owner") {
      if (!data.ownerInfo?.propertyId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: OWNER_INVITE_ERRORS.propertyRequired,
          path: ["ownerInfo", "propertyId"],
        });
      }
      if (!data.ownerInfo?.unitId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: OWNER_INVITE_ERRORS.unitRequired,
          path: ["ownerInfo", "unitId"],
        });
      }
    }
    // For staff roles (manager, staff, admin), validate employeeInfo
    if (
      ["manager", "staff", "admin"].includes(data.role) &&
      data.employeeInfo
    ) {
      if (!data.employeeInfo.jobTitle) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Job title is required for staff roles",
          path: ["employeeInfo", "jobTitle"],
        });
      }
      // Only staff pick a department (role tab) — it scopes their permissions;
      // managers and admins have no department and no way to choose one
      if (data.role === "staff" && !data.employeeInfo.department) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Department is required for staff",
          path: ["employeeInfo", "department"],
        });
      }
    }

    if (
      ["manager", "staff"].includes(data.role) &&
      !data.employeeInfo?.reportsTo
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: REPORTS_TO_REQUIRED_MESSAGE,
        path: ["employeeInfo", "reportsTo"],
      });
    }

    // For vendor role, validate vendorInfo
    if (data.role === "vendor" && data.vendorInfo) {
      if (!data.vendorInfo.contactPerson?.name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Contact person name is required for vendor invitations",
          path: ["vendorInfo", "contactPerson", "name"],
        });
      }
      if (!data.vendorInfo.contactPerson?.email) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Contact person email is required for vendor invitations",
          path: ["vendorInfo", "contactPerson", "email"],
        });
      }
    }

    if (
      data.role === "vendor" &&
      data.vendorInfo?.contactPerson?.email &&
      !z.string().email().safeParse(data.vendorInfo.contactPerson.email).success
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid email address",
        path: ["vendorInfo", "contactPerson", "email"],
      });
    }

    if (
      data.role === "vendor" &&
      data.vendorInfo?.insuranceInfo?.hasInsurance
    ) {
      if (!data.vendorInfo.insuranceInfo.provider) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Insurance provider is required when insurance is available",
          path: ["vendorInfo", "insuranceInfo", "provider"],
        });
      }
      if (!data.vendorInfo.insuranceInfo.policyNumber) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Policy number is required when insurance is available",
          path: ["vendorInfo", "insuranceInfo", "policyNumber"],
        });
      }
    }

    // Validate tenant emergency contact email if provided
    if (
      data.role === "tenant" &&
      data.tenantInfo?.emergencyContact?.email &&
      !z.string().email().safeParse(data.tenantInfo.emergencyContact.email)
        .success
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid emergency contact email",
        path: ["tenantInfo", "emergencyContact", "email"],
      });
    }
  });

export type InvitationFormValues = z.infer<typeof invitationSchema>;

export const accountSetupSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Password must contain at least one uppercase letter, one lowercase letter, and one number"
      ),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    phoneNumber: z.string().optional(),
    location: z.string().optional(),
    timeZone: z.string().min(1, "Please select a timezone"),
    lang: z.string().min(1, "Please select a language"),
    newsletterOptIn: z.boolean().default(false),
    cuid: z.string().optional(),
    token: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type AccountSetupFormValues = z.infer<typeof accountSetupSchema>;

const todayStr = () => new Date().toISOString().slice(0, 10);

export const invitationConsentSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  consentDate: z.string().refine((val) => val === todayStr(), {
    message: "Date must be today's date",
  }),
});

export type InvitationConsentValues = z.infer<typeof invitationConsentSchema>;
