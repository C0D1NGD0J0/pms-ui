export interface ISubscriptionPlan {
  seatPricing: {
    includedSeats: number;
    additionalSeatPriceCents: number;
    maxAdditionalSeats: number;
  };
  limits: {
    maxProperties: number;
    maxUnits: number;
    maxVendors: number;
  };
  pricing: {
    monthly: {
      priceId: string | null;
      lookUpKey: string | null;
      priceInCents: number;
      displayPrice: string;
    };
    annual: {
      priceId: string | null;
      lookUpKey: string | null;
      priceInCents: number;
      displayPrice: string;
      savings: number;
    };
  };
  transactionFeePercent: number;
  achPercentRate?: number; // bank-transfer (auto-debit) fee; the same on every plan
  achFeeCapCents?: number | null; // null = uncapped
  disabledFeatures?: string[];
  isCustomPricing: boolean;
  featuredBadge?: string;
  // Feature flags the plan includes (e.g. facilityWallet), keyed like useEntitlements().hasFeature
  entitlements?: Record<string, boolean>;
  featureList: string[];
  displayOrder: number;
  description: string;
  isFeatured: boolean;
  planName: PlanName;
  trialDays: number;
  ctaText: string;
  name: string;
}

export interface ISubscription {
  paymentGateway: string;
  seats: {
    additional: number;
    additionalCost: number;
  };
  status: "active" | "inactive" | "pending_payment" | "past_due";
  customPriceInCents?: number;
  paymentGatewayId?: string;
  totalMonthlyPrice: number;
  resourceTracker: {
    propertyCount: number;
    unitCount: number;
    seatCount: number;
  };
  client: string;
  planName: PlanName;
  canceledAt?: Date;
  startDate: Date;
  planId: string;
  endDate: Date;
  cuid: string;

  suid: string;
}

export type PlanName = "essential" | "growth" | "portfolio" | "enterprise";

// Actual API response structure (what server currently sends)
export interface IServerSubscriptionPlan {
  planName: string;
  name: string;
  description: string;
  trialDays: number;
  ctaText: string;
  isFeatured: boolean;
  featuredBadge?: string;
  displayOrder: number;
  priceInCents: number;
  transactionFeePercent: number;
  isCustomPricing: boolean;
  seatPricing: {
    includedSeats: number;
    additionalSeatPriceCents: number;
    maxAdditionalSeats: number;
  };
  limits: {
    maxProperties: number;
    maxUnits: number;
    maxVendors: number;
  };
  entitlements: Record<string, boolean>;
  featureList: string[];
  disabledFeatures?: string[];
  pricing: {
    monthly: {
      priceId: string | null;
      priceInCents: number;
      displayPrice: string;
      lookUpKey: string | null;
    };
    annual: {
      priceId: string | null;
      priceInCents: number;
      displayPrice: string;
      savingsPercent: number;
      savingsDisplay: string;
      lookUpKey: string | null;
    };
  };
}
