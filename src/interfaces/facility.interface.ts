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
export type FacilityEntryType = "topup" | "charge" | "adjustment" | "refund";
export type FacilityBalanceStatus = "healthy" | "low" | "owing";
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

export interface FacilityMeterReading {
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
}

export interface FacilityLeaseSummary extends FacilitySpendSummary {
  currency: string;
}

export interface FacilityUnitBalance {
  status: FacilityBalanceStatus;
  unitNumber: string | null;
  tenantName: string | null;
  balanceInCents: number;
  luid: string;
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
  rows: {
    lastReadingDate: string | null;
    ratePerUnitInCents: number;
    lastReading: number | null;
    unitNumber: string | null;
    luid: string;
  }[];
  item: { key: string; name: string; unitLabel: string };
}

export interface FacilityUnitChargesPayload {
  charges: { luid: string; amountInCents: number }[];
  description: string;
  expenseId?: string;
  itemKey: string;
}

export interface FacilityMeterReadingsPayload {
  readings: {
    aiSuggestedReading?: number | null;
    currentReading: number;
    meterReset?: boolean;
    photoKey?: string;
    luid: string;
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
