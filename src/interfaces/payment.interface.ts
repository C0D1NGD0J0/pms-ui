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

/**
 * Payment Record
 */
export interface PaymentRecord {
  pytuid: string; // Payment record unique ID
  cuid: string; // Client unique ID
  luid: string; // Lease unique ID
  maintenanceRequestUid?: string; // MR uid for maintenance/vendor payments
  description?: string; // Job description for maintenance payments
  tenant: {
    uid: string; // Tenant Profile ID
    fullName: string;
    email: string;
    phoneNumber?: string;
    avatar?: string;
  };
  property: {
    pid: string;
    name: string;
    address: string;
  };
  leaseInfo?: {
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
  };
  paymentType: PaymentRecordType;
  baseAmount: number; // Amount in cents
  processingFee: number; // Stripe gateway fee estimate in cents (2.9% + $0.30)
  applicationFee?: number; // Platform's application fee in cents (what platform keeps)
  lineItems?: {
    description: string;
    amountInCents: number;
  }[];
  currency: string;
  status: PaymentRecordStatus;
  invoiceNumber: string; // Invoice/receipt number
  period?: {
    month: number; // 1-12
    year: number; // e.g., 2025
  };
  failure?: {
    retryCount: number; // Number of manual retry attempts made by the tenant
    reason?: string; // Last Stripe error message from invoice.payment_failed webhook
    lastFailedAt?: string;
  };
  isManualEntry?: boolean; // True for cash/check/bank-transfer entries recorded by PM
  paymentMethod?: PaymentMethod; // Payment method used
  invoiceDocument?: {
    url: string;
    key: string;
    generatedAt: string;
  };
  gatewayPaymentId?: string; // Stripe invoice ID
  gatewayChargeId?: string; // Stripe charge ID (only for online payments)
  stripePaymentMethodType?: string; // e.g. 'card', 'acss_debit', 'us_bank_account'
  splitInvoices?: {
    invoiceId: string;
    amount: number;
    category: "rent" | "fees";
    status: "pending" | "paid" | "failed";
    chargeId?: string;
    paidAt?: string;
  }[];
  chargedAt?: string; // When payment was charged (Stripe invoice finalized)
  paidAt?: string;
  dueDate?: string;
  refundedAt?: string; // When refund was processed
  refundedBy?: string; // User ID who approved the refund
  refundAmount?: number; // Refund amount in cents
  refundReason?: string; // Reason for refund
  gatewayRefundId?: string; // Stripe refund ID (e.g., re_xxx)
  refund?: PaymentRefundInfo; // Detail endpoint returns the raw refund subdocument
  dispute?: PaymentDispute;
  padNoticeSentAt?: string; // When the PAD (ACSS) pre-debit notice was sent
  cancelledBy?: string;
  receipt?: {
    url?: string;
    filename?: string;
    key?: string;
    uploadedAt?: string;
  };
  notes?: {
    note: string;
    author: string;
    createdAt: string;
  }[];
  overdueAt?: string;
  cancelledAt?: string;
  vendorPayout?: {
    status: string;
    paidAt?: string;
    transferId?: string;
    vendorName?: string;
    invoiceAmount?: number;
    invoiceCurrency?: string;
  };
  managerReviewRequired?: boolean;
  managerReview?: { reviewedBy?: string; reviewedAt?: string; notes?: string };
  // Details of the tenant's proof of an offline payment (its receipt is in `receipt`)
  tenantProof?: {
    paidAt: string;
    bankName: string;
    senderName: string;
    reference: string;
    submittedAt: string;
  };
  paymentSource?: "cron" | "pm_initiated" | "staff_initiated";
  metadata?: Record<string, any>;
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
  status: PaymentRecordStatus;
  paymentType: PaymentRecordType;
  paymentMethod: PaymentMethod;
  dueDate: string;
  paidAt?: string;
  period?: { month: number; year: number };
  receipt?: { url?: string; filename?: string };
  failure?: {
    retryCount: number; // Number of manual retry attempts; drives retry cap in UI
    reason?: string; // Last Stripe error message — shown as tooltip on FAILED badge
    lastFailedAt?: string;
  };
  currency?: string;
  lineItems?: { description: string; amountInCents: number }[];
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
