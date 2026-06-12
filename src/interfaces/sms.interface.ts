export type SMSMessageType =
  | "visitor_pass"
  | "maintenance_update"
  | "lease_reminder"
  | "verification_otp"
  | "system";

export type SMSStatus = "queued" | "sent" | "delivered" | "failed";

export interface ISMSLog {
  sluid: string;
  cuid: string;
  recipientPhone: string;
  recipientUserId?: string;
  messageType: SMSMessageType;
  status: SMSStatus;
  twilioSid?: string;
  errorCode?: string;
  countedAgainstQuota: boolean;
  sentBy?: string;
  sentAt: string;
}

export interface ISMSQuotaStatus {
  enabled: boolean;
  limit: number;
  used: number;
  remaining: number;
  percentUsed: number;
  resetDate: string;
}

export interface ISMSUsageSummary {
  plan: string;
  monthlyLimit: number;
  currentMonth: number;
  remaining: number;
  percentUsed: number;
  resetDate: string;
  byType: Partial<Record<SMSMessageType, number>>;
  recentLogs: ISMSLog[];
}
