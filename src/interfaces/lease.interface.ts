import type {
  RenewalRequest,
  VacateRequest,
} from "@interfaces/offboarding.interface";

export enum LeaseStatusEnum {
  DRAFT = "draft",
  DRAFT_RENEWAL = "draft_renewal",
  PENDING_SIGNATURE = "pending_signature",
  READY_FOR_SIGNATURE = "ready_for_signature",
  ACTIVE = "active",
  EXPIRED = "expired",
  TERMINATED = "terminated",
  CANCELLED = "cancelled",
}

export enum LeaseTypeEnum {
  FIXED_TERM = "fixed_term",
  MONTH_TO_MONTH = "month_to_month",
}

export enum SigningMethodEnum {
  ELECTRONIC = "electronic",
  MANUAL = "manual",
  PENDING = "pending",
}

export enum PaymentMethodEnum {
  AUTO_DEBIT = "auto-debit",
  CASH = "cash",
  E_TRANSFER = "e-transfer",
  CHECK = "check",
  BANK_TRANSFER = "bank-transfer",
  CREDIT_CARD = "credit_card",
}

export enum UtilityEnum {
  WATER = "water",
  GAS = "gas",
  ELECTRICITY = "electricity",
  INTERNET = "internet",
  CABLE = "cable",
  TRASH = "trash",
  SEWER = "sewer",
  HEATING = "heating",
  COOLING = "cooling",
}

// The lease form names the property, unit and manager by public ids (pid, unit puid, user uid)
export interface LeaseProperty {
  pid: string;
  address?: string;
  puid?: string;
  propertyType?: string;
  hasUnits?: boolean;
  managedBy?: string;
  /** Renewal form data only: rent can be billed yearly in the property's market */
  annualRentAllowed?: boolean;
}

export interface LeaseFees {
  rentAmount: number;
  currency: string;
  rentDueDay: number;
  securityDeposit: number;
  lateFeeAmount?: number;
  lateFeeDays?: number;
  lateFeeType?: "fixed" | "percentage";
  lateFeePercentage?: number;
  acceptedPaymentMethod?: PaymentMethodEnum;
  // Who pays the bank-transfer (auto-debit) fee; card fees always come out of the payout
  processingFeePayer?: ProcessingFeePayer;
  // "annual": billed once a year on the start-date anniversary; rentAmount is then annual / 12
  paymentFrequency?: RentPaymentFrequency;
  annualRentAmount?: number;
  // Shown to the tenant for offline payments (e.g. bank details for a wire)
  paymentInstructions?: string;
  // Facility wallet: the property owns the facility list; the lease opts in and may override amounts
  facility?: LeaseFacilitySettings;
}

export interface LeaseFacilitySettings {
  overrides?: { itemKey: string; amountInCents: number }[];
  settledAt?: string | null;
  enabled: boolean;
}

export type RentPaymentFrequency = "monthly" | "annual";

export type ProcessingFeePayer = "landlord" | "tenant";

/** Leases saved before the option existed, and new leases, have the landlord pay. */
export const DEFAULT_PROCESSING_FEE_PAYER: ProcessingFeePayer = "landlord";

export interface LeaseDuration {
  startDate: Date | string;
  endDate: Date | string;
  moveInDate?: Date | string;
  /** Set when the lease ended early */
  terminationDate?: Date | string;
  moveOutDate?: Date | string;
}

export interface CoTenant {
  name: string;
  email: string;
  phone: string;
  occupation: string | undefined;
  relationship: string | undefined;
}

// deposit / monthlyFee: lease API responses are in cents; create/edit/renewal forms send dollars
export interface PetPolicy {
  allowed: boolean;
  types?: string[];
  maxPets?: number;
  deposit?: number;
  monthlyFee?: number;
}

export interface RenewalOptions {
  autoRenew: boolean;
  noticePeriodDays?: number;
  renewalTermMonths?: number;
  daysBeforeExpiryToGenerateRenewal?: number;
  daysBeforeExpiryToAutoSendSignature?: number;
  autoApproveRenewal?: boolean;
}

export interface LeaseTenantInfo {
  uid?: string; // an existing tenant's user uid
  email?: string;
  firstName?: string;
  lastName?: string;
}

// A document picked in the lease form; sent as multipart field `leaseDocument[i].file`
// (same `{ file }` shape the property documents form uses). Saved documents come back on
// the lease as `documents` (LeaseDocumentItem).
export interface LeaseDocumentUpload {
  file: File;
}

export interface InternalNote {
  note: string;
  html?: string;
  author: string;
  authorId: string;
  timestamp: string;
}

export interface LeaseFormValues {
  property: LeaseProperty;
  tenantInfo: LeaseTenantInfo;
  duration: LeaseDuration;
  fees: LeaseFees;
  type: LeaseTypeEnum;
  signingMethod?: SigningMethodEnum;
  templateType?: string;
  utilitiesIncluded?: UtilityEnum[];
  coTenants?: CoTenant[];
  petPolicy?: PetPolicy;
  renewalOptions?: RenewalOptions;
  internalNotes?: InternalNote[] | string; // TODO: Migrate to InternalNote[] format after UI update
  leaseDocument?: LeaseDocumentUpload[];
  includeManagementFee?: boolean;
  includeParkingInfo?: boolean;
  generateFirstPaymentOnActivation?: boolean;
  autoScheduleInspection?: { moveIn: boolean; moveOut: boolean };
  [key: string]: any;
}

export const defaultLeaseFormValues: LeaseFormValues = {
  property: {
    pid: "",
    address: "",
    puid: "",
  },
  tenantInfo: {
    uid: "",
    email: "",
  },
  duration: {
    startDate: "",
    endDate: "",
    moveInDate: "",
  },
  fees: {
    rentAmount: 0,
    currency: "USD",
    rentDueDay: 1,
    securityDeposit: 0,
    lateFeeAmount: 0,
    lateFeeDays: 0,
    lateFeeType: undefined,
    lateFeePercentage: 0,
    acceptedPaymentMethod: undefined,
    processingFeePayer: DEFAULT_PROCESSING_FEE_PAYER,
    paymentFrequency: "monthly",
    annualRentAmount: undefined,
    paymentInstructions: "",
  },
  type: LeaseTypeEnum.FIXED_TERM,
  signingMethod: undefined,
  templateType: "",
  utilitiesIncluded: [],
  coTenants: [],
  petPolicy: {
    allowed: false,
    types: [],
    maxPets: 0,
    deposit: 0,
    monthlyFee: 0,
  },
  renewalOptions: {
    autoRenew: false,
    noticePeriodDays: 0,
    renewalTermMonths: 0,
    daysBeforeExpiryToGenerateRenewal: 0,
    daysBeforeExpiryToAutoSendSignature: 0,
    autoApproveRenewal: false,
  },
  internalNotes: [],
  leaseDocument: [],
  includeManagementFee: false,
  includeParkingInfo: false,
  generateFirstPaymentOnActivation: false,
  autoScheduleInspection: { moveIn: true, moveOut: false },
};

// Mirrors the API's LeaseTerminationReasonCode; every code but "other" waives the notice period
export const TERMINATION_REASON_CODES = [
  "mutual_agreement",
  "lease_violation",
  "non_payment",
  "property_sale",
  "emergency",
  "other",
] as const;

export type TerminationReasonCode = (typeof TERMINATION_REASON_CODES)[number];

// Body of POST /leases/:cuid/:luid/terminate (field names must match the API schema)
export interface TerminateLeasePayload {
  terminationDate: string;
  terminationReason: string;
  reasonCode?: TerminationReasonCode;
  refundAmount?: number;
  notes?: string;
}

export type ManualActivationSignerRole =
  | "tenant"
  | "co_tenant"
  | "landlord"
  | "property_manager";

export interface ManualActivationSigner {
  name: string;
  email: string;
  role: ManualActivationSignerRole;
}

// Sent as multipart/form-data to POST /leases/:cuid/:luid/activate
export interface ManualActivationPayload {
  signedDocument: File;
  signedDate: string; // YYYY-MM-DD, not in the future
  moveInDate?: string;
  notes?: string;
  signedBy?: ManualActivationSigner[];
}

export interface CreateLeaseRequest extends Omit<LeaseFormValues, "property"> {
  property: LeaseProperty;
}

export interface LeasePreviewRequest {
  property: LeaseProperty;
  tenantInfo: LeaseTenantInfo;
  duration: LeaseDuration;
  fees: LeaseFees;
  type: LeaseTypeEnum;
  utilitiesIncluded?: UtilityEnum[];
  coTenants?: CoTenant[];
  petPolicy?: PetPolicy;
  renewalOptions?: RenewalOptions;
}

/** Why the API won't lease a property yet (approval, management agreement, ownership check). */
export type PropertyLeasingBlock =
  | "not_approved"
  | "management_not_authorized"
  | "ownership_unverified";

export interface LeaseableProperty {
  pid: string;
  name: string;
  address: string;
  propertyType: string;
  leasingBlockedReason?: PropertyLeasingBlock | null;
  /** Rent can be billed yearly in this property's market (Nigeria for now; pms-api MARKET_RULES) */
  annualRentAllowed?: boolean;
  financialInfo?: {
    rentAmount?: number;
    securityDeposit?: number;
    currency?: string;
  };
  units?: {
    puid: string;
    unitNumber: string;
    status: string;
    financialInfo?: {
      rentAmount?: number;
      securityDeposit?: number;
      currency?: string;
    };
  }[];
}

export interface FilteredProperty {
  pid: string;
  name: string;
  propertyType: string;
  reason: string;
}

export interface LeaseablePropertiesMetadata {
  totalProperties: number;
  filteredCount: number;
  filteredProperties?: FilteredProperty[];
}

// Populated property reference (when Mongoose populates `property.id`)
export interface PopulatedLeaseProperty {
  _id: string;
  name: string;
  address: {
    fullAddress: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

// Lease List Interfaces
export interface Lease {
  _id: string;
  luid: string;
  leaseNumber: string;
  cuid: string;
  status: LeaseStatusEnum;
  type: LeaseTypeEnum;
  tenantId: string;
  useInvitationIdAsTenantId?: boolean;
  property: {
    id: string | PopulatedLeaseProperty;
    unitId?: string;
    address: string;
    name?: string;
    propertyType?: string;
  };
  duration: {
    startDate: string;
    endDate: string;
    moveInDate?: string;
    moveOutDate?: string;
    terminationDate?: string;
  };
  fees: {
    rentAmount: number;
    securityDeposit: number;
    rentDueDay: number;
    currency: string;
    lateFeeAmount?: number;
    lateFeeDays?: number;
    lateFeeType?: "fixed" | "percentage";
    lateFeePercentage?: number;
    acceptedPaymentMethod?: string;
  };
  signingMethod: SigningMethodEnum;
  signedDate?: string;
  approvalStatus: string;
  createdAt: string;
  updatedAt: string;
  vacateRequest?: VacateRequest;
  renewalRequest?: RenewalRequest;
  // Virtuals
  daysUntilExpiry?: number | null;
  durationMonths?: number | null;
  isExpiringSoon?: boolean;
  isActive?: boolean;
}

export interface LeaseListItem {
  _id: string;
  luid: string;
  leaseNumber: string;
  status: LeaseStatusEnum;
  type: LeaseTypeEnum;
  tenantEmail?: string;
  propertyAddress: string;
  propertyName?: string;
  unitNumber?: string;
  unitPuid?: string | null;
  rentAmount: number;
  currency: string;
  startDate: string;
  endDate: string;
  daysUntilExpiry?: number | null;
  isExpiringSoon?: boolean;
  isInGracePeriod?: boolean;
  gracePeriodDays?: number;
  expiryGracePeriodDays?: number;
  expiryGracePeriodDaysRemaining?: number;
  rentDueDay?: number;
  acceptedPaymentMethod?: PaymentMethodEnum;
  petsAllowed?: boolean;
  tenant?: {
    id: string;
    uid: string;
    email: string;
    fullName: string;
  };
  property?: {
    pid: string;
    name: string;
    address: string;
    managedByUid?: string;
  };
}

export interface LeaseStats {
  totalLeases: number;
  leasesByStatus: {
    draft: number;
    pending_signature: number;
    active: number;
    expired: number;
    terminated: number;
    cancelled: number;
  };
  averageLeaseDuration: number;
  // Rent can't be summed across currencies, so the API totals it per currency (cents)
  monthlyRentByCurrency: { currency: string; total: number }[];
  expiringIn30Days: number;
  expiringIn60Days: number;
  expiringIn90Days: number;
  occupancyRate: number;
}

export interface FilteredLeasesResponse {
  items: Lease[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Actual API response structure for getFilteredLeases
export interface LeaseListResponse {
  items: LeaseListItem[];
  pagination: {
    total: number;
    perPage: number;
    totalPages: number;
    currentPage: number;
    hasMoreResource: boolean;
  };
}

// Lease Detail Response Interfaces
export interface LeaseDetailResponse {
  success: boolean;
  message: string;
  data: {
    lease: LeaseDetailData;
    property: LeasePropertyDetail;
    unit?: LeaseUnitDetails;
    tenant: LeaseTenantDetail;
    documents: LeaseDocumentItem[];
    activity: LeaseActivityEvent[];
    timeline: LeaseTimeline;
    permissions: LeaseUserPermissions;
    financialSummary: LeaseFinancialSummary;
    renewalMetadata?: RenewalMetadata;
  };
}

export interface LeaseUnitDetails {
  unitId: string;
  unitNumber: string;
  floor: number;
  status: string;
  specifications: {
    totalArea: number;
    bedrooms: number;
    bathrooms: number;
    maxOccupants: number;
  };
}

export interface LeaseDetailData {
  _id: string;
  leaseNumber: string;
  status: LeaseStatusEnum;
  type: LeaseTypeEnum;
  duration: LeaseDuration;
  fees: LeaseFees;
  property: {
    id: string;
    unitId?: string;
    address: { fullAddress: string };
    managedBy?: string;
    // Public ids the edit form preselects and sends back
    pid?: string | null;
    puid?: string | null;
    managedByUid?: string | null;
  };
  tenantUid?: string | null;
  signingMethod: SigningMethodEnum;
  renewalOptions?: RenewalOptions;
  petPolicy?: PetPolicy;
  coTenants?: CoTenant[];
  utilitiesIncluded?: string[];
  legalTerms?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  internalNotes?: InternalNote[] | string; // TODO: Migrate to InternalNote[] format after UI update
  approvalStatus: string;
  approvalDetails?: ApprovalDetail[];
  pendingChangesPreview?: any;
  pendingChanges?: LeasePendingChanges | null;
  createdBy: LeaseUser;
  lastModifiedBy?: LastModifiedBy[];
  eSignature?: ESignature;
  tenant?: LeaseTenantDetail;
  signatures?: Signature[];
  renewalMetadata?: RenewalMetadata;
  vacateRequest?: VacateRequest;
  renewalRequest?: RenewalRequest;
  // Virtuals (computed by backend)
  daysUntilExpiry?: number | null;
  isExpiringSoon?: boolean;
  isActive?: boolean;
}

export type LeasePendingChanges = {
  changes: Partial<Omit<LeaseDetailData, "_id" | "createdAt" | "createdBy">>;
  updatedAt: string;
  updatedBy: string;
  displayName?: string;
};

export interface ApprovalDetail {
  action: string;
  actor: string;
  timestamp: string;
  notes?: string;
}

export interface LastModifiedBy {
  userId: string;
  date: string;
}

export type LeaseESignatureStatus =
  | "not-sent"
  | "sent"
  | "signed"
  | "declined"
  | "voided"
  | "failed"
  | "draft";

export interface ESignature {
  provider: string;
  status: LeaseESignatureStatus;
  documentId?: string;
}

export interface Signature {
  signerId: string;
  signerEmail: string;
  signedAt?: string;
  status: string;
}

export interface LeasePropertyDetail {
  _id: string;
  address: {
    street: string;
    streetNumber: string;
    city: string;
    state: string;
    country: string;
    postCode: string;
    fullAddress: string;
  };
  name: string;
  propertyType: string;
  specifications: {
    totalArea: number;
    lotSize: number;
    bedrooms: number;
    bathrooms: number;
    floors: number;
    garageSpaces: number;
    maxOccupants: number;
  };
  maxAllowedUnits: number;
  pid: string;
  owner: {
    type: string;
  };
  id: string;
}

export interface LeaseTenantDetail {
  id: string;
  avatar?: string;
  email: string;
  phone: string;
  fullname: string;
}

export interface LeaseUser {
  _id: string;
  personalInfo: {
    avatar: {
      url: string;
    };
    firstName: string;
    lastName: string;
    phoneNumber: string;
  };
  fullname: string;
  id: string;
}

export type LeaseDocumentStatus = "active" | "inactive" | "failed" | "deleted";

export interface LeaseDocumentItem {
  documentType: string;
  // Staff see every version; superseded copies are inactive. Tenants only get active ones.
  status?: LeaseDocumentStatus;
  url: string;
  key: string;
  filename: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  uploadedBy: string;
}

export interface LeaseActivityEvent {
  type?: string;
  description: string;
  timestamp: string;
  user: string;
  notes?: string;
}

export interface LeaseTimeline {
  created: string;
  startDate: string;
  endDate?: string;
  moveInDate?: string;
  daysRemaining: number;
  daysElapsed: number;
  isActive: boolean;
  isExpiringSoon: boolean;
  /** Ended early: the lease ends on terminationDate, not endDate */
  isTerminated?: boolean;
  terminationDate?: string;
  progress: number;
}

export interface LeaseUserPermissions {
  canEdit: boolean;
  limitedEdit?: boolean;
  canDelete: boolean;
  canTerminate: boolean;
  canActivate: boolean;
  canDownload: boolean;
  canViewDocuments: boolean;
  canUploadDocuments: boolean;
  canViewActivity: boolean;
  canViewFinancials: boolean;
  canManageSignatures: boolean;
  canGeneratePDF: boolean;
}

export interface LeaseFinancialSummary {
  rentAmount: string;
  rentAmountRaw: number;
  baseRentRaw: number;
  petFee?: string;
  petFeeRaw?: number;
  petDeposit?: string;
  petDepositRaw?: number;
  securityDeposit: string;
  securityDepositRaw: number;
  currency: string;
  rentDueDay: number;
  lateFeeAmount?: number;
  lateFeeDays?: number;
  lateFeeType?: "fixed" | "percentage";
  lateFeePercentage?: number;
  acceptedPaymentMethod?: string;
  totalExpected: number;
  totalPaid: number;
  totalOwed: number;
  lastPaymentDate: string | null;
  nextPaymentDate: string;
  // Management fee (from property, only present when lease.includeManagementFee is true)
  managementFee?: string;
  managementFeeRaw?: number;
  // First-payment breakdown (pro-rated move-in)
  proRatedFirstMonthAmount?: number;
  proRatedFirstMonthFormatted?: string;
  proRatedManagementFeeAmount?: number;
  proRatedTaxAmount?: number;
  proRatedDays?: number;
  proRatedDaysInMonth?: number;
  isFirstMonthFullMonth?: boolean;
  firstPaymentAmount?: number;
  firstPaymentAmountFormatted?: string;
  firstPaymentDate?: string;
  firstPaymentMonth?: string;
  // Last-month breakdown (pro-rated base rent at lease end)
  proRatedLastMonthAmount?: number;
  proRatedLastMonthFormatted?: string;
  proRatedLastMonthDays?: number;
  proRatedLastMonthDaysInMonth?: number;
  proRatedLastMonthDailyRate?: number;
  isLastMonthFullMonth?: boolean;
}

// Lease Renewal Interfaces
// Body of POST /leases/:cuid/:luid/lease_renewal. The renewal keeps the lease's property, unit
// and tenant: their public ids are sent back from the renewal form data and checked by the API.
export interface LeaseRenewalFormValues {
  property?: Pick<LeaseProperty, "pid" | "puid" | "managedBy">;
  tenantInfo?: Pick<LeaseTenantInfo, "uid">;
  duration: LeaseDuration;
  fees: LeaseFees;
  renewalOptions?: RenewalOptions & {
    enableAutoSendForSignature?: boolean;
    daysBeforeExpiryToAutoSendSignature?: number;
    daysBeforeExpiryToGenerateRenewal?: number;
  };
  petPolicy?: PetPolicy;
  coTenants?: CoTenant[];
  utilitiesIncluded?: UtilityEnum[];
  legalTerms?: string;
  internalNotes?: InternalNote[] | string; // TODO: Migrate to InternalNote[] format after UI update
}

/** Rent amounts are in dollars, like the renewal form's `fees.rentAmount`. */
export interface LeaseRentGuideline {
  year: number;
  guidelinePercentage: number;
  maxAllowedRent: number;
  currentRent: number;
  source?: string;
  exemptionNote?: string;
  rentIncreaseForm?: {
    code: string;
    name: string;
    url: string;
    description: string;
  } | null;
}

export interface LeaseRenewalResponse {
  success: boolean;
  message: string;
  warnings?: Array<{ type: string; message: string; [key: string]: unknown }>;
  data: {
    luid: string;
    status: LeaseStatusEnum.DRAFT_RENEWAL;
    approvalStatus: string;
    previousLeaseId: string;
    duration: LeaseDuration;
    fees: LeaseFees;
  };
}

/**
 * Renewal Metadata Interface
 * Pre-calculated renewal information for active/draft_renewal leases
 * Only included in lease response when status is 'active' or 'draft_renewal'
 */
export interface RenewalMetadata {
  daysUntilExpiry: number;
  renewalWindowDays: number;
  isEligible: boolean;
  canRenew: boolean;
  ineligibilityReason: string | null;
  renewalDates: {
    startDate: string;
    endDate: string;
    moveInDate: string;
  };
  // Returned by GET /leases/:cuid/:luid/lease_renewal; public ids only
  renewalFormData: {
    property: {
      pid: string;
      puid: string; // "" when the lease is property-level
      address: string;
      managedBy: string; // the manager's user uid, "" when none
    };
    tenantInfo: {
      uid: string;
    };
    tenant: {
      fullname: string;
    };
    duration: {
      startDate: string;
      endDate: string;
      moveInDate: string;
    };
    fees: LeaseFees;
    type: LeaseTypeEnum;
    signingMethod: SigningMethodEnum;
    renewalOptions: RenewalOptions;
    petPolicy: PetPolicy;
    utilitiesIncluded: string[];
    legalTerms: string;
    coTenants: CoTenant[];
  };
}
