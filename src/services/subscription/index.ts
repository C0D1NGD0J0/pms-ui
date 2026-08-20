import axios from "@configs/axios";
import { buildNestedQuery } from "@utils/helpers";
import { ISubscriptionPlan, NestedQueryParams } from "@src/interfaces";
import { ISMSLogsResponse, IQuotaStatus } from "@interfaces/sms.interface";

class SubscriptionService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/subscriptions`;

  constructor() {}

  async getSubscriptionPlans(params?: NestedQueryParams) {
    try {
      const queryString = buildNestedQuery(params || {});
      let url = `${this.baseUrl}/plans`;
      if (queryString) {
        url += `?${queryString}`;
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
      }>(`${this.baseUrl}/${cuid}/init-subscription-payment`, data, {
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
      }>(`${this.baseUrl}/${cuid}/cancel-subscription`, this.axiosConfig);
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
            accountCreatedAt: Date;
          };
          manualRecords?: {
            countThisPeriod: number;
            quota: number;
            remaining: number;
            overageFeeCents: number;
            overageCount: number;
            projectedOverageCents: number;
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
          additionalSeatsCount: number;
          additionalSeatsCost: number;
          totalMonthlyPrice: number;
          currentSeats: number;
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
        `${this.baseUrl}/${cuid}/sync-from-stripe`,
        {},
        { ...this.axiosConfig, formId: "sync-subscription-from-stripe" }
      );
      return result.data;
    } catch (error) {
      console.error("Error syncing subscription from Stripe:", error);
      throw error;
    }
  }

  async closeAccount(cuid: string, reason?: string) {
    try {
      const result = await axios.post<{
        success: boolean;
        message: string;
        data: { message: string };
      }>(`/api/v1/leases/${cuid}/close-account`, { reason }, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error closing account:", error);
      throw error;
    }
  }

  async closurePreflightCheck(cuid: string) {
    try {
      const result = await axios.get<{
        success: boolean;
        data: {
          canProceed: boolean;
          warnings: Array<{
            type: string;
            message: string;
            count: number;
            totalCents: number;
          }>;
        };
      }>(`/api/v1/leases/${cuid}/closure-preflight`, this.axiosConfig);
      return result.data as {
        canProceed: boolean;
        warnings: Array<{
          type: string;
          message: string;
          count: number;
          totalCents: number;
        }>;
      };
    } catch (error) {
      console.error("Error running closure preflight:", error);
      throw error;
    }
  }

  async getClosureStatus(cuid: string) {
    try {
      const result = await axios.get<{
        success: boolean;
        data: {
          isClosed: boolean;
          closedAt: string | null;
          closureReason: string | null;
          leases: {
            total: number;
            terminated: number;
            completed: number;
            active: number;
          };
          staff: { total: number; disconnected: number };
          vendors: { total: number; disconnected: number };
        };
      }>(`/api/v1/leases/${cuid}/closure-status`, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching closure status:", error);
      throw error;
    }
  }
}

export const subscriptionService = new SubscriptionService();
