import { z } from "zod";
import {
  AccountActivationSchema,
  ResetPasswordSchema,
  SignupSchema,
  LoginSchema,
} from "@validations/auth.validations";

import { UserClient } from "./client.interface";
import type { PayoutProvider } from "./payment.interface";

export type ISignupForm = z.infer<typeof SignupSchema>;
export type IResetPasswordForm = z.infer<typeof ResetPasswordSchema>;
export type IAccountActivationForm = z.infer<typeof AccountActivationSchema>;
export type ILoginForm = z.infer<typeof LoginSchema>;

export interface IClientEntitlements {
  eSignature: boolean;
  maintenanceRequestService: boolean;
  guestPassService: boolean;
  reportingAnalytics: boolean;
  leaseTemplates: boolean;
  vendorManagement: boolean;
  aiTriage: boolean;
  aiInvoiceScanning: boolean;
  inspectionService?: boolean;
  expenseTracking?: boolean;
  smsService?: boolean;
  aiInspectionAnalysis?: boolean;
  aiReportAnalysis?: boolean;
  facilityWallet?: boolean;
  prioritySupport?: boolean;
  whiteLabelling?: boolean;
}

export interface IUserSubscription {
  plan: {
    name: "essential" | "growth" | "portfolio" | "enterprise";
    status: "active" | "inactive" | "pending_payment" | "past_due" | "expired";
    billingInterval: "monthly" | "annual";
  };
}

export interface ICurrentUser {
  preferences: {
    theme?: "light" | "dark";
    lang?: string;
    timezone?: string;
    completedTours?: string[];
  };
  client: {
    cuid: string;
    clientDisplayName: string;
    role: string;
    requiresOnboarding?: boolean;
    vendorPayoutMode?: "express" | "platform_hold";
    tenantFeatures?: {
      smsNotifications: boolean;
      guestPass: boolean;
      inspections: boolean;
      maintenanceRequests: boolean;
      onlinePayments: boolean;
      tenantPortalActive: boolean;
    };
    // PM's facility wallet on/off; missing means on
    facilityWalletEnabled?: boolean;
    isFormerTenant?: boolean;
    pendingDeactivation?: boolean;
    suspension?: {
      isActive: boolean;
      reason?: string;
      at?: string;
    };
  };
  clients: UserClient[];
  fullname: string | null;
  displayName: string;
  avatarUrl: string;
  isActive: boolean;
  email: string;
  uid: string;
  sub: string;
  subscription?: IUserSubscription;
  paymentProcessor?: {
    /** "paystack": Nigerian accounts, paid out to a bank account. Missing = stripe */
    provider?: PayoutProvider;
    isSetup: boolean;
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    needsOnboarding: boolean;
    /** null until onboarding completes, as in IPayoutAccountDetails */
    onboardedAt?: string | null;
  };
  employeeInfo?: {
    department?:
      | "accounting"
      | "maintenance"
      | "operations"
      | "management"
      | "security"
      | "other";
    jobTitle?: string;
  };
  vendorInfo?: {
    vendorId?: string;
    vuid?: string;
    linkedVendorUid?: string;
    isPrimaryVendor?: boolean;
    isLinkedAccount?: boolean;
    payoutAccount?: {
      isSetup: boolean;
      payoutsEnabled: boolean;
      chargesEnabled: boolean;
    };
  };
}
