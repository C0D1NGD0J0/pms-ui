import axios from "@configs/axios";
import { getPaymentProcessorUrls } from "@utils/helpers";
import { PaymentListResponse } from "@interfaces/payment.interface";

class PaymentService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/payments`;

  constructor() {}

  /**
   * Create Stripe Connect account for property manager
   * @param cuid - Client unique identifier
   * @param data - Account creation data (email, country)
   */
  async createConnectAccount(
    cuid: string,
    data: {
      email: string;
      country: string;
    }
  ): Promise<{
    success: boolean;
    data: {
      accountId: string;
      chargesEnabled: boolean;
      payoutsEnabled: boolean;
      detailsSubmitted: boolean;
    };
  }> {
    try {
      const result = await axios.post<{
        success: boolean;
        data: {
          accountId: string;
          chargesEnabled: boolean;
          payoutsEnabled: boolean;
          detailsSubmitted: boolean;
        };
      }>(`${this.baseUrl}/${cuid}/payout-account`, data, { ...this.axiosConfig, formId: "create-connect-account" });
      return result;
    } catch (error) {
      console.error("Error creating Stripe Connect account:", error);
      throw error;
    }
  }

  /**
   * Get Stripe onboarding link for KYC completion
   * @param cuid - Client unique identifier
   */
  async getOnboardingLink(cuid: string): Promise<{
    success: boolean;
    data: { url: string; expiresAt: number };
  }> {
    try {
      const { kycReturnUrl, refreshUrl } = getPaymentProcessorUrls(cuid);
      const result = await axios.get<{
        success: boolean;
        data: { url: string; expiresAt: number };
      }>(`${this.baseUrl}/${cuid}/payout-account/onboard`, {
        ...this.axiosConfig,
        params: { returnUrl: kycReturnUrl, refreshUrl },
      });
      return result;
    } catch (error) {
      console.error("Error getting onboarding link:", error);
      throw error;
    }
  }

  async getAccountUpdateLink(cuid: string): Promise<{
    success: boolean;
    data: { url: string; expiresAt: number };
  }> {
    try {
      const { accountUpdateReturnUrl, refreshUrl } =
        getPaymentProcessorUrls(cuid);
      const result = await axios.get<{
        success: boolean;
        data: { url: string; expiresAt: number };
      }>(`${this.baseUrl}/${cuid}/payout-account/update`, {
        ...this.axiosConfig,
        params: { returnUrl: accountUpdateReturnUrl, refreshUrl },
      });
      return result;
    } catch (error) {
      console.error("Error getting account update link:", error);
      throw error;
    }
  }

  /**
   * Get Stripe Express dashboard login link
   * @param cuid - Client unique identifier
   */
  async getDashboardLink(cuid: string): Promise<{
    success: boolean;
    data: {
      url: string;
      expiresAt: number;
    };
  }> {
    try {
      const result = await axios.get<{
        success: boolean;
        data: {
          url: string;
          expiresAt: number;
        };
      }>(`${this.baseUrl}/${cuid}/payout-account/dashboard`, this.axiosConfig);
      return result;
    } catch (error) {
      console.error("Error getting dashboard link:", error);
      throw error;
    }
  }

  /**
   * Create a rent payment record
   * @param cuid - Client unique identifier
   * @param data - Payment creation data (backend calculates amount from lease)
   */
  async createRentPayment(
    cuid: string,
    data: {
      leaseId: string;
      tenantId: string;
      paymentType: string;
      dueDate?: string;
      daysLate?: number;
      description?: string;
      period?: { month: number; year: number };
    }
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    try {
      const result = await axios.post<{
        success: boolean;
        data: any;
      }>(`${this.baseUrl}/${cuid}`, data, {
        ...this.axiosConfig,
        formId: "create-payment",
      });
      return result;
    } catch (error) {
      console.error("Error creating rent payment:", error);
      throw error;
    }
  }

  /**
   * Get a single payment by ID
   * @param cuid - Client unique identifier
   * @param pytuid - Payment unique identifier
   */
  async getPaymentByUid(
    cuid: string,
    pytuid: string
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    try {
      const result = await axios.get<{
        success: boolean;
        data: any;
      }>(`${this.baseUrl}/${cuid}/${pytuid}`, this.axiosConfig);
      return result;
    } catch (error) {
      console.error("Error fetching payment:", error);
      throw error;
    }
  }

  /**
   * List payments with optional filters
   * @param cuid - Client unique identifier
   * @param filters - Optional filter parameters
   */
  async listPayments(
    cuid: string,
    filters?: {
      status?: string;
      paymentType?: string;
      page?: number;
      limit?: number;
      searchTerm?: string;
      startDate?: string;
      endDate?: string;
      /** PM only: filter stats for a specific tenant (Profile._id). Ignored when role=tenant. */
      tenantId?: string;
      /** Filter payments for a specific lease by its public luid. */
      luid?: string;
    }
  ): Promise<PaymentListResponse> {
    try {
      const queryParams = new URLSearchParams();
      if (filters?.status) queryParams.append("status", filters.status);
      if (filters?.paymentType)
        queryParams.append("paymentType", filters.paymentType);
      if (filters?.page) queryParams.append("page", filters.page.toString());
      if (filters?.limit) queryParams.append("limit", filters.limit.toString());
      if (filters?.searchTerm)
        queryParams.append("searchTerm", filters.searchTerm);
      if (filters?.startDate)
        queryParams.append("startDate", filters.startDate);
      if (filters?.endDate) queryParams.append("endDate", filters.endDate);
      if (filters?.tenantId) queryParams.append("tenantId", filters.tenantId);
      if (filters?.luid) queryParams.append("luid", filters.luid);

      const url = `${this.baseUrl}/${cuid}${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;

      const result = await axios.get<PaymentListResponse>(
        url,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error listing payments:", error);
      throw error;
    }
  }

  /**
   * Record manual payment (cash/check/bank transfer)
   * @param cuid - Client unique identifier
   * @param data - Manual payment data
   */
  async recordManualPayment(
    cuid: string,
    data: FormData
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    try {
      const result = await axios.post<{
        success: boolean;
        data: any;
      }>(`${this.baseUrl}/${cuid}/manual_entry`, data, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        ...this.axiosConfig,
        formId: "record-manual-payment",
      });
      return result;
    } catch (error) {
      console.error("Error recording manual payment:", error);
      throw error;
    }
  }

  /**
   * Cancel a payment
   * @param cuid - Client unique identifier
   * @param pytuid - Payment unique identifier
   */
  async cancelPayment(
    cuid: string,
    pytuid: string
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    try {
      const result = await axios.patch<{
        success: boolean;
        data: any;
      }>(
        `${this.baseUrl}/${cuid}/${pytuid}/cancel`,
        {},
        { ...this.axiosConfig, formId: "cancel-payment" }
      );
      return result;
    } catch (error) {
      console.error("Error cancelling payment:", error);
      throw error;
    }
  }

  async refundPayment(
    cuid: string,
    pytuid: string,
    data: { amount?: number; reason?: string }
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    try {
      const result = await axios.post<{
        success: boolean;
        data: any;
      }>(`${this.baseUrl}/${cuid}/${pytuid}/refund`, data, {
        ...this.axiosConfig,
        formId: "refund-payment",
      });
      return result;
    } catch (error) {
      console.error("Error refunding payment:", error);
      throw error;
    }
  }

  async requestInvoice(
    cuid: string,
    pytuid: string
  ): Promise<
    | { status: "ready"; url: string }
    | { status: "queued"; jobId: string | number }
  > {
    try {
      const result = await axios.post<{
        success: boolean;
        data: { status: "ready"; url: string } | { status: "queued"; jobId: string | number };
      }>(`${this.baseUrl}/${cuid}/${pytuid}/invoice`, {}, this.axiosConfig);
      return (result as any).data;
    } catch (error) {
      console.error("Error requesting invoice:", error);
      throw error;
    }
  }

  async getPayoutBalance(cuid: string): Promise<{
    success: boolean;
    data: {
      available: { amount: number; currency: string }[];
      pending: { amount: number; currency: string }[];
    };
  }> {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/payout-account/balance`,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error fetching payout balance:", error);
      throw error;
    }
  }

  async getPayoutSchedule(cuid: string): Promise<{
    success: boolean;
    data: {
      interval: 'daily' | 'weekly' | 'monthly';
      weeklyAnchor?: string;
      monthlyAnchor?: number;
      delayDays?: number;
    };
  }> {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/payout-account/schedule`,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error fetching payout schedule:", error);
      throw error;
    }
  }

  async updatePayoutSchedule(
    cuid: string,
    data: { interval: 'daily' | 'weekly' | 'monthly'; weeklyAnchor?: string }
  ): Promise<{ success: boolean; data: null; message?: string }> {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/payout-account/schedule`,
        data,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error updating payout schedule:", error);
      throw error;
    }
  }

  async getPayoutHistory(
    cuid: string,
    params?: { limit?: number; cursor?: string }
  ): Promise<{
    success: boolean;
    data: {
      payouts: {
        id: string;
        amount: number;
        currency: string;
        status: string;
        arrivalDate: string;
        createdAt: string;
        description?: string;
      }[];
      hasMore: boolean;
      nextCursor?: string;
    };
  }> {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/payout-account/history`,
        { ...this.axiosConfig, params }
      );
      return result;
    } catch (error) {
      console.error("Error fetching payout history:", error);
      throw error;
    }
  }

  /**
   * Get payment statistics and analytics
   * @param cuid - Client unique identifier
   */
  async payCharge(
    cuid: string,
    pytuid: string
  ): Promise<{ success: boolean; data: any }> {
    try {
      const result = await axios.post<{ success: boolean; data: any }>(
        `${this.baseUrl}/${cuid}/${pytuid}/pay`,
        {},
        { ...this.axiosConfig, formId: "pay-charge" }
      );
      return result;
    } catch (error) {
      console.error("Error paying charge:", error);
      throw error;
    }
  }

  /**
   * Transfer funds from PM's Stripe Connect account to vendor's Connect account.
   * @param cuid - Client unique identifier
   * @param mruid - Maintenance request UID whose approved invoice is being paid out
   */
  async payVendor(cuid: string, mruid: string): Promise<{ success: boolean; data: any }> {
    try {
      const result = await axios.post<{ success: boolean; data: any }>(
        `${this.baseUrl}/${cuid}/vendor-payout/${mruid}`,
        {},
        { ...this.axiosConfig, formId: "pay-vendor" }
      );
      return result;
    } catch (error) {
      console.error("Error paying vendor:", error);
      throw error;
    }
  }

  /**
   * Get payment statistics and analytics.
   * @param cuid - Client unique identifier
   * @param tenantId - PM only: scope stats to a specific tenant (Profile._id). Ignored when role=tenant.
   */
  async getPaymentStats(
    cuid: string,
    tenantId?: string
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    try {
      const result = await axios.get<{
        success: boolean;
        data: any;
      }>(`${this.baseUrl}/${cuid}/stats`, {
        ...this.axiosConfig,
        params: tenantId ? { tenantId } : undefined,
      });
      return result;
    } catch (error) {
      console.error("Error fetching payment stats:", error);
      throw error;
    }
  }
}

export const paymentService = new PaymentService();
