/**
 * Payment Processor Status
 * Information about property manager's Stripe Connect account status
 */
export interface PaymentProcessor {
  isSetup: boolean; // Does PaymentProcessor record exist?
  chargesEnabled: boolean; // Has PM completed KYC verification? (can accept charges)
  payoutsEnabled: boolean; // Can PM receive payouts to bank account?
  needsOnboarding: boolean; // Needs to complete Stripe KYC?
  onboardedAt?: string; // ISO date when KYC was completed
}

/**
 * Create Stripe Connect Account Request
 */
export interface CreateConnectAccountRequest {
  email: string; // Property manager's business email
  country: string; // 2-letter ISO country code (e.g., "US", "CA", "GB")
  businessType: "individual" | "company";
}

/**
 * Create Stripe Connect Account Response
 */
export interface CreateConnectAccountResponse {
  success: boolean;
  data: {
    accountId: string; // Stripe Connect account ID (acct_xxx)
    chargesEnabled: boolean; // false (KYC not done yet)
    payoutsEnabled: boolean; // false
    detailsSubmitted: boolean; // false
  };
}

/**
 * Onboarding Link Response
 */
export interface OnboardingLinkResponse {
  success: boolean;
  data: {
    url: string; // Stripe onboarding URL
    expiresAt: number; // Unix timestamp
  };
}

/**
 * Dashboard Link Response
 */
export interface DashboardLinkResponse {
  success: boolean;
  data: {
    url: string; // Stripe Express dashboard URL
    expiresAt: number; // Unix timestamp
  };
}

/**
 * Payment Record Type
 * Must match backend: app/interfaces/payments.interface.ts
 */
export enum PaymentRecordType {
  SECURITY_DEPOSIT = "security_deposit",
  DEPOSIT_REFUND = "deposit_refund",
  FACILITY_TOPUP = "facility_topup",
  MAINTENANCE = "maintenance",
  LATE_FEE = "late_fee",
  RENT = "rent",
}

/**
 * Payment Method
 * Must match backend: app/interfaces/payments.interface.ts
 */
export enum PaymentMethod {
  ONLINE = "online",
  BANK_TRANSFER = "bank_transfer",
  CHECK = "check",
  CASH = "cash",
  OTHER = "other",
}

/**
 * Payment Record Status
 * Must match backend: app/interfaces/payments.interface.ts
 */
export enum PaymentRecordStatus {
  PENDING = "pending",
  OVERDUE = "overdue",
  PAID = "paid",
  FAILED = "failed",
  CANCELLED = "cancelled",
  PENDING_REFUND = "pending_refund",
  PROCESSING = "processing",
  REFUNDED = "refunded",
}

/**
 * Machine-readable payment error codes, returned as `code` on error responses.
 * Must match backend: app/interfaces/payments.interface.ts (PaymentErrorCode)
 */
export enum PaymentErrorCode {
  VENDOR_PAYOUT_REVERSAL_REQUIRED = "VENDOR_PAYOUT_REVERSAL_REQUIRED",
  CHARGE_SELECTION_REQUIRED = "CHARGE_SELECTION_REQUIRED",
  CHARGE_ALREADY_SETTLED = "CHARGE_ALREADY_SETTLED",
  DEBIT_IN_PROGRESS = "DEBIT_IN_PROGRESS",
  AMOUNT_MISMATCH = "AMOUNT_MISMATCH",
}

/**
 * Refund subdocument on a payment record.
 * `amount` is CUMULATIVE refunded cents: partial refunds keep the payment PAID and further
 * refunds are allowed up to `baseAmount - amount`; the status becomes REFUNDED only when fully refunded.
 */
export interface PaymentRefundInfo {
  amount?: number;
  pendingAmount?: number; // PENDING_REFUND: staged deposit refund not yet sent; added to amount on release
  refundedAt?: string;
  refundedBy?: string;
  reason?: string;
  gatewayRefundId?: string;
  vendorTransferReversalId?: string; // Maintenance refund that pulled the vendor payout back
  failureReason?: string; // Last gateway refund failure — cleared when a refund succeeds
  failedAt?: string;
  processedAt?: string; // Paystack confirmed a card refund reached the tenant
}

export interface RefundPaymentRequest {
  amount?: number; // cents — omit to refund the remaining amount
  reason?: string;
  // Maintenance charge whose vendor was already paid: confirm pulling the payout back
  reverseVendorTransfer?: boolean;
}

export type PaymentDisputeStatus =
  | "open"
  | "won"
  | "lost"
  | "needs_response"
  | "under_review"
  | "closed";

export interface PaymentDispute {
  status?: PaymentDisputeStatus;
  disputeId?: string;
  amount?: number; // cents
  reason?: string;
  resolvedAt?: string;
}

/** Tenant on a payment, as the detail endpoint returns it. */
export interface PaymentTenantSummary {
  uid: string; // tenant profile id
  fullName: string;
  email: string;
  phoneNumber?: string;
  avatar?: string;
}

export interface PaymentPropertySummary {
  pid: string;
  name: string;
  address: string;
}

/** The lease a charge belongs to, with the property and manager details shown beside it. */
/** Unit and payment instructions on a bill sent to an external unit owner (no lease). */
export interface PaymentOwnerUnitInfo {
  acceptedPaymentMethod: string | null;
  paymentInstructions: string | null;
  propertyName: string | null;
  address: string | null;
  unitNumber: string;
  puid: string;
}

export interface PaymentLeaseInfo {
  leaseUid: string;
  leaseNumber: string;
  status: string;
  unitNumber?: string;
  propertyName?: string;
  propertyType?: string;
  propertyStatus?: string;
  bedrooms?: number;
  bathrooms?: number;
  address?: string;
  startDate?: string;
  endDate?: string;
  // How the tenant pays: offline leases pay outside the app and send proof
  acceptedPaymentMethod?: string;
  paymentInstructions?: string;
  propertyManager?: {
    fullName: string;
    email: string;
    phoneNumber?: string;
  };
}

export interface PaymentLineItem {
  description: string;
  amountInCents: number;
}

export interface PaymentPeriod {
  month: number; // 1-12
  year: number;
}

export interface PaymentFailure {
  retryCount: number; // manual retries by the tenant; drives the retry cap in the UI
  reason?: string; // last gateway error, shown on the FAILED badge
  lastFailedAt?: string;
}

/** A receipt file: staff-uploaded, or the tenant's proof of an offline payment. */
export interface PaymentReceipt {
  url?: string;
  filename?: string;
  key?: string;
  uploadedAt?: string;
}

export interface PaymentNote {
  note: string;
  author: string;
  createdAt: string;
}

export interface PaymentInvoiceDocument {
  url: string;
  key: string;
  generatedAt: string;
}

/** Stripe PAD charges over the per-transaction limit are split into rent and fees invoices. */
export interface PaymentSplitInvoice {
  invoiceId: string;
  amount: number;
  category: "rent" | "fees";
  status: "pending" | "paid" | "failed";
  chargeId?: string;
  paidAt?: string;
}

export interface PaymentVendorPayout {
  status: string;
  paidAt?: string;
  transferId?: string;
  vendorName?: string;
  invoiceAmount?: number;
  invoiceCurrency?: string;
}

export interface PaymentManagerReview {
  reviewedBy?: string;
  reviewedAt?: string;
  notes?: string;
}

/** Details of a tenant's proof of an offline payment (its file is the payment's `receipt`). */
export interface TenantPaymentProof {
  paidAt: string;
  bankName: string;
  senderName: string;
  reference: string;
  submittedAt: string;
}

/**
 * A payment record as the detail endpoint returns it. Refunds are only in `refund` (see
 * getRefundDetails); the list endpoint's flat `refundAmount` is on PaymentListItem.
 */
export interface PaymentRecord {
  pytuid: string;
  cuid: string;
  luid: string;
  maintenanceRequestUid?: string; // maintenance and vendor payments
  description?: string; // job description for maintenance payments
  tenant: PaymentTenantSummary;
  property: PaymentPropertySummary;
  leaseInfo?: PaymentLeaseInfo;
  // Bills sent to an external unit owner (no lease): their unit and how to pay
  ownerUnitInfo?: PaymentOwnerUnitInfo | null;

  // Money (all amounts in cents)
  paymentType: PaymentRecordType;
  baseAmount: number;
  processingFee: number; // gateway fee estimate
  applicationFee?: number; // the platform's share
  tenantFee?: number; // bank-transfer fee the tenant pays on top of baseAmount
  lineItems?: PaymentLineItem[];
  currency: string;
  period?: PaymentPeriod;

  // Status and dates
  status: PaymentRecordStatus;
  invoiceNumber: string;
  dueDate?: string;
  chargedAt?: string;
  paidAt?: string;
  overdueAt?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  padNoticeSentAt?: string; // PAD (ACSS) pre-debit notice
  failure?: PaymentFailure;

  // How it was paid
  isManualEntry?: boolean; // cash, cheque or transfer recorded by staff
  paymentMethod?: PaymentMethod;
  paymentSource?: "cron" | "pm_initiated" | "staff_initiated";
  gatewayPaymentId?: string; // Stripe invoice id, or a Paystack `psk-` reference
  gatewayChargeId?: string; // online payments only
  stripePaymentMethodType?: string; // e.g. 'card', 'acss_debit', 'us_bank_account'
  splitInvoices?: PaymentSplitInvoice[];

  // Documents and review
  invoiceDocument?: PaymentInvoiceDocument;
  receipt?: PaymentReceipt;
  notes?: PaymentNote[];
  managerReviewRequired?: boolean;
  managerReview?: PaymentManagerReview;
  tenantProof?: TenantPaymentProof;

  refund?: PaymentRefundInfo;
  dispute?: PaymentDispute;
  vendorPayout?: PaymentVendorPayout;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create Rent Payment Request
 */
export interface CreateRentPaymentRequest {
  luid: string; // Lease unique ID
  tenant: string; // Tenant Profile ID (not User ID)
  paymentType: PaymentRecordType;
  paymentMethod?: "bank_transfer" | "card" | "check" | "cash" | "other";
  dueDate?: string;
  notes?: string;
  metadata?: Record<string, any>;
  // NOTE: No baseAmount - backend calculates from lease.calculateFees()
}

/**
 * Record Manual Payment Request
 */
export interface RecordManualPaymentRequest {
  paymentType: PaymentRecordType;
  paymentMethod: ManualPaymentMethod;
  status?: PaymentRecordStatus.PAID; // Manual entries can only be recorded as paid
  baseAmount: number; // Amount in cents
  processingFee?: number; // Fee in cents
  paidAt: string; // ISO date string — cannot be in the future
  tenantUid: string; // Tenant's user uid
  leaseId?: string; // Optional lease ID
  propertyId?: string; // Property pid — used when no lease
  unitId?: string; // Unit puid — used when no lease
  pytuid?: string; // Open charge to settle — omit to let the API auto-match one
  mruid?: string; // Maintenance request the payment is for
  description?: string;
  receipt?: {
    url: string;
    filename: string;
    key: string;
  };
  period?: {
    month: number; // 1-12
    year: number; // e.g., 2025
  };
}

/** Whether a manual entry settled an existing open charge or created a new PAID record */
export type ManualEntryOutcome = "settled" | "created";

/** Payment methods a PM may record by hand — online payments only come from the gateway */
export type ManualPaymentMethod = Exclude<PaymentMethod, PaymentMethod.ONLINE>;

/** Charges a manual payment can settle */
export const OPEN_CHARGE_STATUSES = [
  PaymentRecordStatus.PENDING,
  PaymentRecordStatus.OVERDUE,
  PaymentRecordStatus.FAILED,
] as const;

/**
 * Payment List Item
 * Simplified payment data returned by the list endpoint
 */
export interface PaymentListItem {
  pytuid: string;
  tenant: {
    fullName: string;
    email?: string;
  } | null;
  property: string;
  amount: number;
  baseAmount: number;
  processingFee: number;
  applicationFee?: number; // Platform's application fee in cents
  tenantFee?: number; // Bank-transfer fee the tenant pays on top of baseAmount, in cents
  status: PaymentRecordStatus;
  paymentType: PaymentRecordType;
  paymentMethod: PaymentMethod;
  dueDate: string;
  paidAt?: string;
  period?: PaymentPeriod;
  receipt?: Pick<PaymentReceipt, "url" | "filename">;
  failure?: PaymentFailure;
  currency?: string;
  lineItems?: PaymentLineItem[];
  maintenanceRequestUid?: string;
  managerReviewRequired?: boolean;
  refundAmount?: number; // Cumulative refunded cents (partial refunds stay PAID)
  refundedAt?: string;
}

/**
 * Payment List Response
 */
export interface PaymentListResponse {
  success: boolean;
  data: {
    items: PaymentListItem[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      pages: number;
    };
  };
}

/**
 * Payment Stats
 * NOTE: Stats are calculated on-demand, not stored
 */
export interface PaymentStats {
  expectedRevenue: number; // Total expected this period
  collected: number; // Total paid (status: PAID)
  pending: number; // Total pending (status: PENDING)
  overdue: number; // Total overdue (status: OVERDUE)
  refunded: number; // Total refunded (status: REFUNDED)
  collectionRate: number; // (collected / expectedRevenue) * 100
  currency: string; // Client's currency
}

/**
 * Payment Filter Options
 */
export interface PaymentFilterOptions {
  status?: PaymentRecordStatus;
  paymentType?: PaymentRecordType;
  dateRange?: {
    start: string;
    end: string;
  };
  searchTerm?: string;
}

// ── Payment Method (Stripe) ──────────────────────────────────────────────────

export type StripePaymentMethodType =
  | "acss_debit"
  | "us_bank_account"
  | "sepa_debit"
  | "bacs_debit"
  | "card";

export interface PaymentMethodCardInfo {
  hasCard: boolean;
  paymentMethodId?: string;
  brand?: string;
  last4?: string;
}

export interface PaymentMethodData {
  hasPaymentMethod: boolean;
  // Paystack accounts save a card on the first card payment; there is no bank debit
  provider?: PayoutProvider;
  bankName?: string;
  last4?: string;
  accountType?: string;
  type?: StripePaymentMethodType;
  card?: PaymentMethodCardInfo;
}

export const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type Weekday = (typeof WEEKDAYS)[number];

export type InstantPayoutIneligibleReason =
  | "country_not_supported"
  | "payouts_not_enabled"
  | "payouts_blocked"
  | "payouts_paused"
  | "open_disputes"
  | "no_instant_balance"
  | "pricing_unavailable";

/** Amounts in cents, straight from Stripe (the fee is set in Stripe, not in the app) */
export interface InstantPayoutQuote {
  eligible: boolean;
  /** Balance is above Stripe's per-payout maximum; the rest goes out with the weekly payout */
  capped?: boolean;
  reason?: InstantPayoutIneligibleReason;
  available: number;
  fee: number;
  net: number;
  currency?: string;
}

// ── Payout account (payment settings) ────────────────────────────────────────

/** "stripe": Stripe Connect. "paystack": Nigerian accounts, paid out to a bank account. */
export type PayoutProvider = "stripe" | "paystack";

/** Only the last 4 characters of identifiers come from the API. */
export interface IPayoutAccountDetails {
  provider: PayoutProvider;
  accountIdLast4: string;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  onboardedAt: string | null;
  bank: {
    bankName: string;
    accountName: string;
    accountNumberLast4: string;
  } | null;
}

/** Which payout setup the account uses, and what is set up (null until then). */
export interface IPayoutAccountInfo {
  provider: PayoutProvider;
  account: IPayoutAccountDetails | null;
}

export interface IPayoutBank {
  name: string;
  code: string;
}

export interface IPayoutBankAccountInput {
  bankCode: string;
  accountNumber: string;
}
