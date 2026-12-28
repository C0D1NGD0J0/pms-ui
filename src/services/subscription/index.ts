import axios from "@configs/axios";
import { ISubscriptionPlan } from "@src/interfaces";
import type { IdentitySessionStatus } from "@interfaces/client.interface";
import { ISMSLogsResponse, IQuotaStatus } from "@interfaces/sms.interface";

class SubscriptionService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/subscriptions`;

  constructor() {}

  async getSubscriptionPlans(currency?: string) {
    try {
      let url = `${this.baseUrl}/plans`;
      if (currency) {
        url += `?currency=${encodeURIComponent(currency)}`;
      }

      const result = await axios.get<{ data: ISubscriptionPlan[] }>(
        url,
        this.axiosConfig
      );
      return (result as any).data;
    } catch (error) {
      console.error("Error fetching subscription plans:", error);
      throw error;
    }
  }

  async initSubscriptionPayment(
    cuid: string,
    data: {
      priceId?: string;
      lookupKey?: string;
      billingInterval?: "monthly" | "annual";
      planName?: string;
      successUrl: string;
      cancelUrl: string;
    }
  ): Promise<{
    success: boolean;
    message: string;
    data: {
      checkoutUrl: string;
      sessionId: string;
    };
  }> {
    try {
      const result = await axios.post<{
        success: boolean;
        message: string;
        data: {
          checkoutUrl: string;
          sessionId: string;
        };
      }>(`${this.baseUrl}/${cuid}/checkout`, data, {
        ...this.axiosConfig,
        formId: "subscription_checkout",
      });
      return result;
    } catch (error) {
      console.error("Error initializing subscription payment:", error);
      throw error;
    }
  }

  async downgradeToEssential(cuid: string) {
    try {
      const result = await axios.post<{
        success: boolean;
        message: string;
        data: {
          subscription: {
            planName: string;
            status: string;
          };
        };
      }>(
        `${this.baseUrl}/${cuid}/downgrade-to-essential`,
        {},
        { ...this.axiosConfig, formId: "downgrade_to_essential" }
      );
      return result.data;
    } catch (error) {
      console.error("Error downgrading subscription:", error);
      throw error;
    }
  }

  async cancelSubscription(cuid: string) {
    try {
      const result = await axios.delete<{
        success: boolean;
        message: string;
        data: {
          _id: string;
          status: string;
          canceledAt: string;
          planName: string;
        };
      }>(`${this.baseUrl}/${cuid}`, {
        ...this.axiosConfig,
        formId: "cancel-subscription",
      });
      return result.data;
    } catch (error) {
      console.error("Error canceling subscription:", error);
      throw error;
    }
  }

  async getPlanUsage(cuid: string) {
    try {
      const result = await axios.get<{
        success: boolean;
        data: {
          plan: {
            name: string;
            status: string;
            billingInterval: string;
            startDate: string;
            endDate: string;
          };
          usage: {
            properties: number;
            units: number;
            seats: number;
          };
          limits: {
            properties: number;
            units: number;
            seats: number;
          };
          isLimitReached: {
            properties: boolean;
            units: boolean;
            seats: boolean;
          };
          seatInfo?: {
            includedSeats: number;
            additionalSeats: number;
            totalAllowed: number;
            maxAdditionalSeats: number;
            additionalSeatPriceCents: number;
            availableForPurchase: number;
          };
          verification?: {
            isVerified: boolean;
            requiresVerification: boolean;
            gracePeriodExpired: boolean;
            daysRemaining: number | null;
            method?: "identity" | "bank_account" | null;
            status?: IdentitySessionStatus | null;
            lastError?: string | null;
            deadline?: string | null;
            accountCreatedAt: Date;
          };
          manualRecords?: {
            countThisPeriod: number;
            quota: number; // -1 = unlimited
            remaining: number | null; // null when unlimited
            overageFeeCents: number;
            overageCount: number;
            projectedOverageCents: number;
          };
          reportGenerationUsage?: {
            countThisPeriod: number;
            quota: number; // -1 = unlimited
            remaining: number | null; // null when unlimited
            percentUsed: number;
          };
        };
      }>(`${this.baseUrl}/${cuid}/plan-usage`, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching plan usage:", error);
      throw error;
    }
  }

  async manageSeats(cuid: string, seatDelta: number) {
    try {
      const result = await axios.post<{
        success: boolean;
        message: string;
        data: {
          seats: {
            additional: number;
            additionalCost: number;
          };
          totalMonthlyPrice: number;
          resourceTracker: {
            seatCount: number;
          };
          billingInterval: "monthly" | "annual";
          paymentGateway: {
            seatItemId: string;
          };
        };
      }>(
        `${this.baseUrl}/${cuid}/seats`,
        { seatDelta },
        { ...this.axiosConfig, formId: "manage_seats" }
      );
      return result.data;
    } catch (error) {
      console.error("Error managing seats:", error);
      throw error;
    }
  }

  async getSMSQuota(cuid: string) {
    try {
      const result = await axios.get<{
        success: boolean;
        data: IQuotaStatus;
      }>(`${this.baseUrl}/${cuid}/sms-quota`, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching SMS quota:", error);
      throw error;
    }
  }

  async getSMSLogs(
    cuid: string,
    filters?: {
      messageType?: string;
      status?: string;
      limit?: number;
      page?: number;
    }
  ) {
    try {
      const params = new URLSearchParams();
      if (filters?.messageType)
        params.append("messageType", filters.messageType);
      if (filters?.status) params.append("status", filters.status);
      if (filters?.limit) params.append("limit", String(filters.limit));
      if (filters?.page) params.append("page", String(filters.page));

      const query = params.toString();
      const url = query
        ? `${this.baseUrl}/${cuid}/sms-logs?${query}`
        : `${this.baseUrl}/${cuid}/sms-logs`;

      const result = await axios.get<{
        success: boolean;
        data: ISMSLogsResponse;
      }>(url, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching SMS logs:", error);
      throw error;
    }
  }

  async getEntitlements(cuid: string) {
    try {
      const result = await axios.get<{
        success: boolean;
        data: {
          subscription?: {
            plan: { name: string; status: string; billingInterval: string };
            entitlements: Record<string, boolean>;
            paymentFlow?: {
              requiresPayment: boolean;
              reason: string | null;
              gracePeriodEndsAt: string | null;
              daysUntilDowngrade: number | null;
            };
          };
          clientEntitlements: Record<string, boolean> | null;
        };
      }>(`${this.baseUrl}/${cuid}/entitlements`, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching entitlements:", error);
      throw error;
    }
  }

  async syncFromStripe(cuid: string) {
    try {
      const result = await axios.post<{
        success: boolean;
        message: string;
        data: {
          planName: string;
          status: string;
          startDate: string;
          endDate: string;
        };
      }>(
        `${this.baseUrl}/${cuid}/sync`,
        {},
        { ...this.axiosConfig, formId: "sync-subscription-from-stripe" }
      );
      return result.data;
    } catch (error) {
      console.error("Error syncing subscription from Stripe:", error);
      throw error;
    }
  }
}

export const subscriptionService = new SubscriptionService();
