export type SMSMessageType =
  | "otp"
  | "visitor_pass"
  | "maintenance_update"
  | "lease_reminder"
  | "system";

export type SMSStatus = "queued" | "sent" | "delivered" | "failed";

export interface ISMSLog {
  smsuid: string;
  cuid: string;
  recipientPhone: string;
  messageType: SMSMessageType;
  status: SMSStatus;
  twilioSid?: string;
  errorCode?: string;
  sentBy?: string;
  sentAt: string;
  createdAt: string;
}

export interface IQuotaStatus {
  enabled: boolean;
  limit: number;
  quotaUsed: number;
  remainingQuota: number;
  percentUsed: number;
  resetDate: string;
}

export interface IPhoneVerification {
  verified: boolean;
  verifiedAt?: string;
  verifiedPhone?: string;
}

export interface ISMSConsent {
  consented: boolean;
  consentedAt?: string;
  revokedAt?: string;
}

export interface ISMSLogsResponse {
  items: ISMSLog[];
  pagination?: {
    hasMoreResource: boolean;
    currentPage: number;
    totalPages: number;
    perPage: number;
    total: number;
  };
}

export interface ISendOTPResult {
  success: boolean;
  twilioSid?: string;
  error?: string;
}

export interface IVerifyOTPResult {
  verified: boolean;
  error?: string;
}
