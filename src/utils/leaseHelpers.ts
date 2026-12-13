import { UserRole } from "@utils/permissions";
import { toDateInputString } from "@utils/dateFormatter";
import { centsToDollarAmount } from "@utils/currencyMapper";
import {
  differenceInCalendarDays,
  startOfToday,
  addMonths,
  addYears,
  addDays,
  format,
  parse,
} from "date-fns";
import {
  DEFAULT_PROCESSING_FEE_PAYER,
  LeaseRenewalFormValues,
  defaultLeaseFormValues,
  LeaseDocumentItem,
  SigningMethodEnum,
  LeaseDetailData,
  LeaseFormValues,
  LeaseStatusEnum,
  PetPolicy,
} from "@interfaces/lease.interface";

/** Monthly figure for a yearly amount, to the cent (the API recomputes it the same way). */
export const monthlyFromAnnual = (annual: number): number =>
  Math.round((annual / 12) * 100) / 100;

/**
 * Earliest end date ("YYYY-MM-DD") for a lease paid yearly: a full year from the start. The end
 * date is the lease's last day (inclusive), so a lease starting Nov 1, 2026 can end Oct 31, 2027
 * — 365 days — and the first anniversary (Nov 1) starts the next lease-year. The first year's
 * rent is due on the start date. The API applies the same rule (validateAnnualLeaseTerm).
 */
export const annualLeaseMinimumEndDate = (startDate: string): string =>
  format(
    addDays(addYears(parse(startDate, "yyyy-MM-dd", new Date()), 1), -1),
    "yyyy-MM-dd"
  );

const centsToFormAmount = (cents?: number): number | undefined =>
  cents != null ? centsToDollarAmount(cents) : cents;

/** Pet deposit and monthly fee are stored in cents; the lease form edits dollars. */
export function transformPetPolicyForForm(petPolicy?: PetPolicy): PetPolicy {
  if (!petPolicy) return defaultLeaseFormValues.petPolicy as PetPolicy;
  return {
    ...petPolicy,
    deposit: centsToFormAmount(petPolicy.deposit),
    monthlyFee: centsToFormAmount(petPolicy.monthlyFee),
  };
}

export function transformLeaseForDuplication(
  rawLeaseData: LeaseDetailData
): Partial<LeaseFormValues> {
  return {
    property: {
      pid: "",
      puid: "",
      address: "",
    },
    fees: {
      rentAmount: centsToDollarAmount(rawLeaseData.fees.rentAmount ?? 0),
      currency: rawLeaseData.fees.currency,
      rentDueDay: rawLeaseData.fees.rentDueDay,
      securityDeposit: centsToDollarAmount(
        rawLeaseData.fees.securityDeposit ?? 0
      ),
      lateFeeAmount:
        rawLeaseData.fees.lateFeeAmount != null
          ? centsToDollarAmount(rawLeaseData.fees.lateFeeAmount)
          : undefined,
      lateFeeDays: rawLeaseData.fees.lateFeeDays,
      lateFeeType: rawLeaseData.fees.lateFeeType,
      lateFeePercentage: rawLeaseData.fees.lateFeePercentage,
      acceptedPaymentMethod: rawLeaseData.fees.acceptedPaymentMethod,
      processingFeePayer:
        rawLeaseData.fees.processingFeePayer ?? DEFAULT_PROCESSING_FEE_PAYER,
      paymentFrequency: rawLeaseData.fees.paymentFrequency ?? "monthly",
      // Only yearly leases have an annual rent; monthly ones must not send one
      annualRentAmount:
        rawLeaseData.fees.paymentFrequency === "annual" &&
        rawLeaseData.fees.annualRentAmount != null
          ? centsToDollarAmount(rawLeaseData.fees.annualRentAmount)
          : undefined,
      paymentInstructions: rawLeaseData.fees.paymentInstructions ?? "",
      ...(rawLeaseData.fees.facility
        ? {
            facility: {
              enabled: rawLeaseData.fees.facility.enabled,
              overrides: rawLeaseData.fees.facility.overrides ?? [],
            },
          }
        : {}),
    },
    type: rawLeaseData.type,
    templateType: (rawLeaseData as any).templateType || "",
    signingMethod: rawLeaseData.signingMethod,
    utilitiesIncluded: (rawLeaseData.utilitiesIncluded || []) as any,
    petPolicy: transformPetPolicyForForm(rawLeaseData.petPolicy),
    renewalOptions:
      rawLeaseData.renewalOptions || defaultLeaseFormValues.renewalOptions,
    tenantInfo: {
      uid: "",
      email: "",
      firstName: "",
      lastName: "",
    },
    duration: {
      startDate: "",
      endDate: "",
      moveInDate: "",
    },
    coTenants: [],
    leaseDocument: [],
    internalNotes: "",
  };
}

export function transformLeaseForEdit(
  rawLeaseData: LeaseDetailData
): Partial<LeaseFormValues> {
  // The raw lease (includeFormattedData=false) carries the public ids the form sends back:
  // property pid, unit puid, manager uid and tenant uid
  const tenant = rawLeaseData.tenant;
  const tenantUid = rawLeaseData.tenantUid;

  return {
    property: {
      pid: rawLeaseData.property.pid || "",
      puid: rawLeaseData.property.puid || "",
      address: rawLeaseData.property.address.fullAddress || "",
      propertyType: (rawLeaseData as any).metadata?.propertyType || "",
      managedBy: rawLeaseData.property.managedByUid || "",
    },
    fees: {
      rentAmount: centsToDollarAmount(rawLeaseData.fees.rentAmount ?? 0),
      currency: rawLeaseData.fees.currency,
      rentDueDay: rawLeaseData.fees.rentDueDay,
      securityDeposit: centsToDollarAmount(
        rawLeaseData.fees.securityDeposit ?? 0
      ),
      lateFeeAmount:
        rawLeaseData.fees.lateFeeAmount != null
          ? centsToDollarAmount(rawLeaseData.fees.lateFeeAmount)
          : undefined,
      lateFeeDays: rawLeaseData.fees.lateFeeDays,
      lateFeeType: rawLeaseData.fees.lateFeeType,
      lateFeePercentage: rawLeaseData.fees.lateFeePercentage,
      acceptedPaymentMethod: rawLeaseData.fees.acceptedPaymentMethod,
      processingFeePayer:
        rawLeaseData.fees.processingFeePayer ?? DEFAULT_PROCESSING_FEE_PAYER,
      paymentFrequency: rawLeaseData.fees.paymentFrequency ?? "monthly",
      // Only yearly leases have an annual rent; monthly ones must not send one
      annualRentAmount:
        rawLeaseData.fees.paymentFrequency === "annual" &&
        rawLeaseData.fees.annualRentAmount != null
          ? centsToDollarAmount(rawLeaseData.fees.annualRentAmount)
          : undefined,
      paymentInstructions: rawLeaseData.fees.paymentInstructions ?? "",
      ...(rawLeaseData.fees.facility
        ? {
            facility: {
              enabled: rawLeaseData.fees.facility.enabled,
              overrides: rawLeaseData.fees.facility.overrides ?? [],
            },
          }
        : {}),
    },
    type: rawLeaseData.type,
    templateType: (rawLeaseData as any).templateType || "",
    signingMethod: rawLeaseData.signingMethod,
    utilitiesIncluded: (rawLeaseData.utilitiesIncluded || []) as any,
    petPolicy: transformPetPolicyForForm(rawLeaseData.petPolicy),
    renewalOptions:
      rawLeaseData.renewalOptions || defaultLeaseFormValues.renewalOptions,
    tenantInfo: tenant
      ? {
          uid: tenantUid || "",
          email: tenant.email || "",
          firstName: (tenant as any).firstName || "",
          lastName: (tenant as any).lastName || "",
        }
      : tenantUid
        ? {
            uid: tenantUid,
            email: undefined,
            firstName: undefined,
            lastName: undefined,
          }
        : defaultLeaseFormValues.tenantInfo,
    duration: {
      startDate: rawLeaseData.duration.startDate
        ? String(rawLeaseData.duration.startDate).split("T")[0]
        : "",
      endDate: rawLeaseData.duration.endDate
        ? String(rawLeaseData.duration.endDate).split("T")[0]
        : "",
      moveInDate: rawLeaseData.duration.moveInDate
        ? String(rawLeaseData.duration.moveInDate).split("T")[0]
        : "",
    },
    coTenants: rawLeaseData.coTenants || [],
    leaseDocument: [],
    internalNotes: rawLeaseData.internalNotes || "",
    includeManagementFee: (rawLeaseData as any).includeManagementFee ?? false,
    includeParkingInfo: (rawLeaseData as any).includeParkingInfo ?? false,
    generateFirstPaymentOnActivation:
      (rawLeaseData as any).generateFirstPaymentOnActivation ?? false,
    autoScheduleInspection: (rawLeaseData as any).autoScheduleInspection ?? {
      moveIn: true,
      moveOut: false,
    },
  };
}

/**
 * The renewal request body: the renewal terms plus the public ids of the lease being renewed
 * (pid, unit puid, manager and tenant uids) exactly as the renewal form data returned them.
 */
export function buildLeaseRenewalPayload(
  values: LeaseFormValues
): LeaseRenewalFormValues {
  return {
    property: {
      pid: values.property?.pid ?? "",
      puid: values.property?.puid || undefined,
      managedBy: values.property?.managedBy || undefined,
    },
    tenantInfo: { uid: values.tenantInfo?.uid || undefined },
    duration: values.duration,
    fees: values.fees,
    renewalOptions: values.renewalOptions,
    petPolicy: values.petPolicy,
    coTenants: values.coTenants,
    utilitiesIncluded: values.utilitiesIncluded,
    legalTerms: values.legalTerms,
    // The renewal endpoint takes a single free-text note
    ...(typeof values.internalNotes === "string" && {
      internalNotes: values.internalNotes,
    }),
  };
}

/**
 * Validation result interface
 */
export interface LeaseValidationResult {
  canProceed: boolean;
  limitedEdit?: boolean;
  reason?: string;
  action?: "redirect" | "error";
}

/**
 * Check if a lease can be renewed
 */
export function canRenewLease(
  lease: LeaseDetailData,
  userRole: UserRole | null
): LeaseValidationResult {
  if (!userRole) {
    return {
      canProceed: false,
      reason: "You must be logged in to renew a lease",
      action: "redirect",
    };
  }

  if (
    userRole !== UserRole.MANAGER &&
    userRole !== UserRole.ADMIN &&
    userRole !== UserRole.SUPER_ADMIN &&
    lease.status !== LeaseStatusEnum.DRAFT
  ) {
    return {
      canProceed: false,
      reason: "Only managers and administrators can modify lease renewals",
      action: "error",
    };
  }

  // Lease must be active/draft_renewal to be eligible for renewal
  if (
    ![LeaseStatusEnum.ACTIVE, LeaseStatusEnum.DRAFT_RENEWAL].includes(
      lease.status as LeaseStatusEnum
    )
  ) {
    return {
      canProceed: false,
      reason: `Cannot renew a ${lease.status} lease. Only active leases can be renewed.`,
      action: "error",
    };
  }

  return { canProceed: true };
}

/**
 * Whether "Send for Signature" applies. Mirrors the API: it only sends leases that are
 * ready for signature, and moves an approved draft (from before that status existed)
 * into it on the way. Drafts still awaiting approval can't be sent.
 */
export function canSendLeaseForSignature(
  lease: Pick<LeaseDetailData, "status" | "approvalStatus" | "signingMethod">
): boolean {
  if (lease.signingMethod !== SigningMethodEnum.ELECTRONIC) return false;
  return (
    lease.status === LeaseStatusEnum.READY_FOR_SIGNATURE ||
    (lease.status === LeaseStatusEnum.DRAFT &&
      lease.approvalStatus === "approved")
  );
}

/**
 * Whether "Manually Activate" applies: the lease is signed outside the platform (manual or
 * "Decide Later"), and is ready for signature or an approved draft. Mirrors the API rule.
 */
export function canManuallyActivateLease(
  lease: Pick<LeaseDetailData, "status" | "approvalStatus" | "signingMethod">
): boolean {
  if (lease.signingMethod === SigningMethodEnum.ELECTRONIC) return false;
  return (
    lease.status === LeaseStatusEnum.READY_FOR_SIGNATURE ||
    (lease.status === LeaseStatusEnum.DRAFT &&
      lease.approvalStatus === "approved")
  );
}

export const SIGNED_LEASE_DOCUMENT_TYPE = "signed_lease";

/**
 * Documents to list for a lease: only the current (active) version of each, with the
 * signed lease first. Documents saved before versioning have no status and count as active.
 */
export function getVisibleLeaseDocuments(
  documents: LeaseDocumentItem[] = []
): LeaseDocumentItem[] {
  const isSignedLease = (doc: LeaseDocumentItem) =>
    doc.documentType === SIGNED_LEASE_DOCUMENT_TYPE;
  return documents
    .filter((doc) => !doc.status || doc.status === "active")
    .sort((a, b) => Number(isSignedLease(b)) - Number(isSignedLease(a)));
}

/**
 * The term the API drafts when a renewal request is approved: starts the day after the
 * current end date and runs for the requested number of months. Returns YYYY-MM-DD dates.
 */
export function getProposedRenewalTerm(
  currentEndDate: string | Date,
  termMonths: number
): { startDate: string; endDate: string } {
  const endDay = parse(
    toDateInputString(currentEndDate, { utc: true }),
    "yyyy-MM-dd",
    new Date()
  );
  const startDate = addDays(endDay, 1);
  return {
    startDate: format(startDate, "yyyy-MM-dd"),
    endDate: format(addMonths(startDate, termMonths), "yyyy-MM-dd"),
  };
}

/**
 * Check if a lease can be edited
 */
export function canEditLease(
  lease: LeaseDetailData,
  userRole: UserRole | null
): LeaseValidationResult {
  // Must be logged in
  if (!userRole) {
    return {
      canProceed: false,
      reason: "You must be logged in to edit a lease",
      action: "redirect",
    };
  }

  // Only draft and draft_renewal leases can be edited
  const editableStatuses = [
    LeaseStatusEnum.DRAFT,
    LeaseStatusEnum.DRAFT_RENEWAL,
  ];

  if (!editableStatuses.includes(lease.status as LeaseStatusEnum)) {
    // Provide specific error messages based on status
    if (lease.status === LeaseStatusEnum.PENDING_SIGNATURE) {
      return {
        canProceed: false,
        reason:
          "Cannot edit lease that is pending signatures. Cancel the signature request first to make changes.",
        action: "error",
      };
    }

    if (lease.status === LeaseStatusEnum.ACTIVE) {
      if (userRole === UserRole.SUPER_ADMIN) {
        return {
          canProceed: true,
          limitedEdit: true,
          reason:
            "Active lease: only administrative fields (late fees, payment method, notes, documents, renewal options) can be edited. Core terms require a new lease.",
        };
      }
      return {
        canProceed: false,
        reason:
          "Cannot edit active lease. To make changes, you can create a lease amendment or renewal.",
        action: "error",
      };
    }

    if (lease.status === LeaseStatusEnum.EXPIRED) {
      if (
        userRole === UserRole.SUPER_ADMIN ||
        userRole === UserRole.ROOT_ADMIN
      ) {
        return {
          canProceed: true,
          limitedEdit: true,
          reason:
            "Expired lease: only internal notes and documents can be edited. Core terms are locked.",
        };
      }
      return {
        canProceed: false,
        reason:
          "Cannot edit expired lease. Only super administrators can make limited changes.",
        action: "error",
      };
    }

    return {
      canProceed: false,
      reason: `Cannot edit ${lease.status} lease. Only draft and draft_renewal leases can be edited.`,
      action: "error",
    };
  }

  return { canProceed: true };
}

/**
 * Calculate how many days late a payment is based on the lease's rent due day.
 * Returns 0 if rent is not yet past due.
 */
export function getDaysUntilExpiry(endDate: string): number | null {
  if (!endDate) return null;
  const localEnd = parse(endDate.slice(0, 10), "yyyy-MM-dd", startOfToday());
  return differenceInCalendarDays(localEnd, startOfToday());
}

export function getGracePeriodInfo(
  daysUntilExpiry: number | null,
  gracePeriodDays: number
): { isInGracePeriod: boolean; gracePeriodDaysRemaining: number } {
  const isInGracePeriod =
    daysUntilExpiry != null &&
    daysUntilExpiry < 0 &&
    Math.abs(daysUntilExpiry) <= gracePeriodDays;
  const gracePeriodDaysRemaining = isInGracePeriod
    ? Math.max(0, gracePeriodDays - Math.abs(daysUntilExpiry!))
    : 0;
  return { isInGracePeriod, gracePeriodDaysRemaining };
}

export function calculateDaysLate(rentDueDay: number): number {
  const today = new Date();
  const dueThisMonth = new Date(
    today.getFullYear(),
    today.getMonth(),
    rentDueDay
  );
  const ref =
    dueThisMonth <= today
      ? dueThisMonth
      : new Date(today.getFullYear(), today.getMonth() - 1, rentDueDay);
  return Math.max(
    0,
    Math.floor((today.getTime() - ref.getTime()) / 86_400_000)
  );
}
