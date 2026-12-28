export type FacilityCategory =
  | "maintenance"
  | "cleaning"
  | "security"
  | "diesel"
  | "power"
  | "water"
  | "waste"
  | "other"
  | "gas";

export type FacilityItemKind = "fixed" | "variable" | "metered";
export type FacilityBillingFrequency = "quarterly" | "annual";

/**
 * Billing kinds each category allows; the first is the default. Mirrors pms-api
 * FACILITY_CATEGORY_KINDS — flat services are fixed, diesel is variable, utilities are
 * metered or variable, "other" is open.
 */
export const FACILITY_CATEGORY_KINDS: Record<
  FacilityCategory,
  FacilityItemKind[]
> = {
  maintenance: ["fixed"],
  cleaning: ["fixed"],
  security: ["fixed"],
  waste: ["fixed"],
  diesel: ["variable"],
  water: ["metered", "variable"],
  power: ["metered", "variable"],
  gas: ["metered", "variable"],
  other: ["fixed", "variable", "metered"],
};
type FacilityEntryType = "topup" | "charge" | "adjustment" | "refund";
/** "settled": a closed wallet refunded at move-out */
export type FacilityBalanceStatus = "healthy" | "low" | "owing" | "settled";
export type MeterScanWarning =
  | "unusually_high"
  | "lower_than_last"
  | "low_confidence"
  | "unreadable";

export interface FacilityItem {
  meter?: { unitLabel: string; ratePerUnitInCents: number };
  category: FacilityCategory;
  kind: FacilityItemKind;
  amountInCents: number;
  name: string;
  key: string;
}

export interface PropertyFacilitySettings {
  billingFrequency: FacilityBillingFrequency;
  lowBalanceThresholdInCents: number;
  items: FacilityItem[];
}

/** Settings form payload: new items have no key yet. */
export interface PropertyFacilitySettingsPayload extends Omit<
  PropertyFacilitySettings,
  "items"
> {
  items: (Omit<FacilityItem, "key"> & { key?: string })[];
}

interface FacilityMeterReading {
  aiSuggestedReading?: number | null;
  photo?: { key: string; url?: string };
  ratePerUnitInCents: number;
  previousReading: number;
  currentReading: number;
  meterReset?: boolean;
  unitLabel: string;
  usage: number;
}

export interface FacilityLedgerEntry {
  meterReading?: FacilityMeterReading;
  category?: FacilityCategory;
  type: FacilityEntryType;
  amountInCents: number;
  description: string;
  createdAt: string;
  currency: string;
  reason?: string;
  batchId?: string;
  fleuid: string;
  _id: string;
}

export interface FacilityLeaseAccount {
  billingFrequency: FacilityBillingFrequency | null;
  lowBalanceThresholdInCents: number;
  entries: FacilityLedgerEntry[];
  topUpPerPeriodInCents: number;
  status: FacilityBalanceStatus;
  settledAt?: string | null;
  pagination?: {
    hasMoreResource: boolean;
    currentPage: number;
    totalPages: number;
    perPage: number;
    total: number;
  };
  balanceInCents: number;
  items: FacilityItem[];
  currency: string;
  enabled: boolean;
  luid: string;
}

/** An external unit owner's wallet (same shape as a lease wallet, keyed by their unit). */
export interface FacilityOwnerAccount extends Omit<
  FacilityLeaseAccount,
  "luid"
> {
  acceptedPaymentMethod: string | null;
  accountType: "owner";
  accountId: string;
  puid: string;
}

/** One of the logged-in owner's units, with property details and wallet balance. */
export interface OwnedUnit {
  property: {
    manager: {
      fullName: string;
      email: string | null;
      phoneNumber: string | null;
    } | null;
    address: string | null;
    name: string | null;
    pid: string | null;
  };
  facility: {
    billingFrequency: FacilityBillingFrequency | null;
    currency: string | null;
    balanceInCents: number;
    items: FacilityItem[];
    enabled: boolean;
  };
  totalArea: number | null;
  bathrooms: number | null;
  bedrooms: number | null;
  floor: number | null;
  unitNumber: string;
  unitType: string;
  puid: string;
}

export interface FacilitySpendSummary {
  spentByCategory: Partial<Record<FacilityCategory, number>>;
  toppedUpInCents: number;
  spentInCents: number;
  /** Sum of every ledger entry: refunds and adjustments included */
  heldInCents?: number;
}

export interface FacilityLeaseSummary extends FacilitySpendSummary {
  currency: string;
}

/** Picks one wallet: a tenant's by lease (luid), or an outside owner's by their unit (puid). */
export type FacilityWalletTarget = { luid: string } | { puid: string };

/** A unit's outside owner and their facility billing settings (staff unit page). */
export interface FacilityUnitOwner {
  owner: {
    // Accepted their invitation and can log in; otherwise contact details only
    linked: boolean;
    phone: string | null;
    email: string | null;
    name: string | null;
  } | null;
  facility: {
    overrides: { itemKey: string; amountInCents: number }[];
    acceptedPaymentMethod: string | null;
    paymentInstructions: string | null;
    accountId: string | null;
    enrolledAt: string | null;
    settledAt: string | null;
    enabled: boolean;
  };
  puid: string;
}

export interface FacilityOwnerBillingPayload {
  overrides?: { itemKey: string; amountInCents: number }[];
  acceptedPaymentMethod?: string;
  paymentInstructions?: string;
  enabled: boolean;
}

/** Who a wallet belongs to: a tenant through their lease, or an outside unit owner. */
type FacilityAccountType = "lease" | "owner";

/**
 * Identifies one wallet in staff lists. `accountId` is what charges and readings send;
 * lease rows link to the lease (luid), owner rows to the unit page (puid).
 */
export interface FacilityWalletKeys {
  accountType: FacilityAccountType;
  puid: string | null;
  luid: string | null;
  accountId: string;
}

export interface FacilityUnitBalance extends FacilityWalletKeys {
  status: FacilityBalanceStatus;
  // The tenant on the lease, or the unit's owner
  billedName: string | null;
  unitNumber: string | null;
  balanceInCents: number;
}

export interface FacilityPropertySummary extends FacilitySpendSummary {
  settings: PropertyFacilitySettings | null;
  units: FacilityUnitBalance[];
  unitsOwing: number;
  currency: string;
}

export interface FacilityPropertyRow {
  hasMeteredItem: boolean;
  balanceInCents: number;
  unitsOnWallet: number;
  unitsOwing: number;
  unitsLow: number;
  name: string;
  pid: string;
}

export interface FacilityAttentionUnit extends FacilityUnitBalance {
  propertyName: string;
  pid: string;
}

/** Account-wide overview for the staff Facility page. */
export interface FacilityClientSummary extends FacilitySpendSummary {
  attention: FacilityAttentionUnit[];
  properties: FacilityPropertyRow[];
  unitsOnWallet: number;
  unitsOwing: number;
  currency: string;
}

export interface FacilityMeterSheet {
  rows: (FacilityWalletKeys & {
    lastReadingDate: string | null;
    ratePerUnitInCents: number;
    lastReading: number | null;
    unitNumber: string | null;
  })[];
  item: { key: string; name: string; unitLabel: string };
}

export interface FacilityUnitChargesPayload {
  charges: { accountId: string; amountInCents: number }[];
  description: string;
  // The expense this round passes on to the wallets (its public id)
  expuid?: string;
  itemKey: string;
}

/** A charge round staff entered on a property (typed amounts or a meter round). */
export interface FacilityChargeRound {
  charges: { accountId: string; amountInCents: number }[];
  expuid: string | null;
  totalInCents: number;
  isMeterRound: boolean;
  description: string;
  createdAt: string;
  batchId: string;
  itemKey: string;
}

export interface FacilityMeterReadingsPayload {
  readings: {
    aiSuggestedReading?: number | null;
    currentReading: number;
    meterReset?: boolean;
    photoKey?: string;
    accountId: string;
  }[];
  itemKey: string;
}

export interface FacilityMeterScanResult {
  suggestion: {
    warnings: MeterScanWarning[];
    reading: number | null;
    confidence: number;
    notes?: string;
  };
  photo: { key: string; url?: string } | null;
  previousReading: number | null;
  unitLabel: string;
}

export interface FacilitySettleResult {
  action: "refunded" | "billed" | "none" | "already_settled";
  amountInCents: number;
}
