export type UserClient = {
  cuid: string;
  displayName: string;
  // What the API sends for the account name
  clientDisplayName?: string;
  isConnected: boolean;
  isSuspended?: boolean;
};

export interface IClientAccountType {
  category: "business" | "individual";
  billingInterval: "monthly" | "annual";
  isEnterpriseAccount: boolean;
}

/**
 * created: sent to Stripe, nothing submitted · processing: Stripe is checking the document ·
 * requires_input: the check failed (lastError says why) · canceled: abandoned
 */
export type IdentitySessionStatus =
  | "created"
  | "processing"
  | "requires_input"
  | "canceled"
  | "stripe_verified"
  | "bank_account_verified";

export interface IClientIdentityVerification {
  sessionId?: string;
  sessionStatus?: IdentitySessionStatus;
  /** Stripe's last_error.code from a failed check, e.g. document_expired */
  lastError?: string | null;
  documentType?: string;
  issuingCountry?: string;
  expiryDate?: Date | string | null;
  verifiedBy?: string | null;
  verifiedAt?: Date | string | null;
}

export interface IClientContactInfo {
  email?: string;
  phoneNumber?: string;
  contactPerson?: string;
}

export interface IClientCompanyProfile {
  legalEntityName?: string;
  companyAddress?: string;
  tradingName?: string;
  companyEmail?: string;
  registrationNumber?: string;
  website?: string;
  companyPhone?: string;
  contactInfo: IClientContactInfo;
}

export interface IClientNotificationPreferences {
  email: boolean;
  sms: boolean;
  inApp: boolean;
}

export interface ITenantFeatureSettings {
  smsNotifications: boolean;
  guestPass: boolean;
  inspections: boolean;
  maintenanceRequests: boolean;
  onlinePayments: boolean;
  tenantPortalActive: boolean;
}

export interface IClientSettings {
  notificationPreferences: IClientNotificationPreferences;
  timeZone: string;
  lang: string;
  vendorPayoutMode?: "express" | "platform_hold";
  defaultCurrency?: string;
  tenantFeatures?: ITenantFeatureSettings;
  // PM's own on/off for the facility wallet; missing means on
  facilityWallet?: { enabled: boolean };
  requireDepositRefundApproval?: boolean;
}

export interface IClientSubscription {
  subscriptionId: string;
  suid: string;
  cuid: string;
  planName: string;
  status: string;
  billingInterval: "monthly" | "annual";
  totalMonthlyPrice: number;
  nextBillingDate: string;
  canceledAt: string | null;
  pendingDowngradeAt: string | null;
  // Flat counts, as sent by GET /clients/:cuid (client.service getClientDetails)
  currentSeats: number;
  currentProperties: number;
  currentUnits: number;
  seatInfo?: {
    includedSeats: number;
    additionalSeats: number;
    totalAvailable: number;
    maxAdditionalSeats: number;
    availableForPurchase: number;
    additionalSeatCost: number;
  };
  paymentMethod?: {
    brand: string;
    last4: string;
  } | null;
  billingHistory?: Array<{
    invoiceId: string;
    number: string;
    amountPaid: number;
    currency: string;
    paidAt: string;
    period: {
      start: string;
      end: string;
    };
    pdfUrl?: string;
    hostedUrl?: string;
  }>;
}

export interface IClient {
  cuid: string;
  accountType: IClientAccountType;
  dataProcessingConsent?: boolean;
  identityVerification?: IClientIdentityVerification;
  subscription?: IClientSubscription;
  isVerified: boolean;
  accountAdmin:
    | string
    | {
        id: string;
        email: string;
        profile: {
          firstName: string;
          lastName: string;
          displayName: string;
          avatarUrl?: string;
        };
      };
  displayName?: string;
  companyProfile: IClientCompanyProfile;
  settings: IClientSettings;
  verificationDeadline?: Date | string | null;
  deletedAt?: Date | string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  verifiedBy: string;
  clientStats: {
    totalUsers: number;
    totalProperties: number;
  };
  id: string;
}

// Form-specific interfaces
export type IClientFormData = Omit<
  IClient,
  "cuid" | "accountAdmin" | "subscription" | "createdAt" | "updatedAt"
>;

// Account overview metrics
export interface IAccountMetric {
  label: string;
  value: string | number;
  description?: string;
  icon: React.ReactNode;
  color?: "default" | "success" | "warning" | "danger" | "revenue";
}
