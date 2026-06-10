import { z } from "zod";
import { GDPRSettings } from "@store/interface";
import {
  AccountActivationSchema,
  ResetPasswordSchema,
  SignupSchema,
  LoginSchema,
} from "@validations/auth.validations";

import { UserClient } from "./client.interface";

export type ISignupForm = z.infer<typeof SignupSchema>;
export type IResetPasswordForm = z.infer<typeof ResetPasswordSchema>;
export type IAccountActivationForm = z.infer<typeof AccountActivationSchema>;
export type ILoginForm = z.infer<typeof LoginSchema>;

export interface IClientEntitlements {
  eSignature: boolean;
  MaintenanceRequestService: boolean;
  VisitorPassService: boolean;
  reportingAnalytics: boolean;
  leaseTemplates: boolean;
  vendorManagement: boolean;
  aiTriage: boolean;
  aiInvoiceScanning: boolean;
  prioritySupport?: boolean;
}

export interface IUserSubscription {
  plan: {
    name: "essential" | "growth" | "portfolio";
    status: "active" | "inactive" | "pending_payment" | "past_due" | "expired";
    billingInterval: "monthly" | "annual";
  };
  entitlements: IClientEntitlements;
  paymentFlow?: {
    requiresPayment: boolean;
    reason:
      | "pending_signup"
      | "grace_period"
      | "expired"
      | "pending_payment"
      | "past_due"
      | null;
    gracePeriodEndsAt: string | null;
    daysUntilDowngrade: number | null;
  };
}

export interface ICurrentUser {
  preferences: {
    theme?: "light" | "dark";
    lang?: string;
    timezone?: string;
  };
  client: {
    cuid: string;
    clientDisplayName: string;
    role: string;
    requiresOnboarding?: boolean;
    vendorPayoutMode?: "express" | "platform_hold";
    tenantFeatures?: {
      smsNotifications: boolean;
      visitorPass: boolean;
      maintenanceRequests: boolean;
      onlinePayments: boolean;
      tenantPortalActive: boolean;
    };
    isFormerTenant?: boolean;
  };
  clients: UserClient[];
  fullname: string | null;
  permissions: string[];
  displayName: string;
  gdpr?: GDPRSettings;
  avatarUrl: string;
  isActive: boolean;
  email: string;
  uid: string;
  sub: string;
  /**
   * Feature flags from the client's subscription — available for ALL roles.
   * Vendors and tenants use this to gate features (AI scanning, eSign, etc.)
   * since `subscription` is only populated for PM roles.
   */
  clientEntitlements: IClientEntitlements;
  subscription?: IUserSubscription;
  paymentProcessor?: {
    isSetup: boolean;
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    needsOnboarding: boolean;
    accountId?: string;
    accountType?: string;
    onboardedAt?: string;
  };
  employeeInfo?: {
    department?:
      | "accounting"
      | "maintenance"
      | "operations"
      | "management"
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
