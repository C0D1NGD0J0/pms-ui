import axios from "@configs/axios";
import { getPaymentProcessorUrls } from "@utils/helpers";
import {
  IPayoutBankAccountInput,
  RefundPaymentRequest,
  PaymentListResponse,
  PaymentRecordStatus,
  IPayoutAccountInfo,
  InstantPayoutQuote,
  IPayoutBank,
  Weekday,
} from "@interfaces/payment.interface";

class PaymentService {
  private readonly baseUrl = `/api/v1/payments`;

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
    return axios.post<{
      success: boolean;
      data: {
        accountId: string;
        chargesEnabled: boolean;
        payoutsEnabled: boolean;
        detailsSubmitted: boolean;
      };
    }>(`${this.baseUrl}/${cuid}/payout-account`, data, {
      formId: "create-connect-account",
    });
  }

  async getOnboardingLink(cuid: string): Promise<{
    success: boolean;
    data: { url: string; expiresAt: number };
  }> {
    const { kycReturnUrl, refreshUrl } = getPaymentProcessorUrls(cuid);
    return axios.get<{
      success: boolean;
      data: { url: string; expiresAt: number };
    }>(`${this.baseUrl}/${cuid}/payout-account/onboard`, {
      returnUrl: kycReturnUrl,
      refreshUrl,
    });
  }

  async getAccountUpdateLink(cuid: string): Promise<{
    success: boolean;
    data: { url: string; expiresAt: number };
  }> {
    const { accountUpdateReturnUrl, refreshUrl } =
      getPaymentProcessorUrls(cuid);
    return axios.get<{
      success: boolean;
      data: { url: string; expiresAt: number };
    }>(`${this.baseUrl}/${cuid}/payout-account/update`, {
      returnUrl: accountUpdateReturnUrl,
      refreshUrl,
    });
  }

  async getDashboardLink(cuid: string): Promise<{
    success: boolean;
    data: {
      url: string;
      expiresAt: number;
    };
  }> {
    return axios.get<{
      success: boolean;
      data: {
        url: string;
        expiresAt: number;
      };
    }>(`${this.baseUrl}/${cuid}/payout-account/dashboard`);
  }

  async createRentPayment(
    cuid: string,
    data: {
      leaseId: string;
      tenantUid: string;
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
    return axios.post<{
      success: boolean;
      data: any;
    }>(`${this.baseUrl}/${cuid}`, data, {
      formId: "create-payment",
    });
  }

  async getPaymentByUid(
    cuid: string,
    pytuid: string
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    return axios.get<{
      success: boolean;
      data: any;
    }>(`${this.baseUrl}/${cuid}/${pytuid}`);
  }

  // The API derives the charge amount from the approved invoice — only mruid is accepted
  async ensureMaintenanceCharge(
    cuid: string,
    mruid: string
  ): Promise<{ pytuid: string; [key: string]: any }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/maintenance-charge/ensure`,
      { mruid },
      { formId: `ensure-maintenance-charge-${mruid}` }
    );
  }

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
      tenantUid?: string;
      luid?: string;
      maintenanceRequestUid?: string;
      sortDirection?: "asc" | "desc";
      pendingReview?: boolean;
    }
  ): Promise<PaymentListResponse> {
    const queryParams = new URLSearchParams();
    if (filters?.status) queryParams.append("status", filters.status);
    // The API reads the payment-type filter from `type`
    if (filters?.paymentType) queryParams.append("type", filters.paymentType);
    if (filters?.page) queryParams.append("page", filters.page.toString());
    if (filters?.limit) queryParams.append("limit", filters.limit.toString());
    if (filters?.searchTerm)
      queryParams.append("searchTerm", filters.searchTerm);
    if (filters?.startDate) queryParams.append("startDate", filters.startDate);
    if (filters?.endDate) queryParams.append("endDate", filters.endDate);
    if (filters?.tenantUid) queryParams.append("tenantUid", filters.tenantUid);
    if (filters?.luid) queryParams.append("luid", filters.luid);
    if (filters?.maintenanceRequestUid)
      queryParams.append(
        "maintenanceRequestUid",
        filters.maintenanceRequestUid
      );
    if (filters?.sortDirection)
      queryParams.append("sortDirection", filters.sortDirection);
    if (filters?.pendingReview !== undefined)
      queryParams.append("pendingReview", String(filters.pendingReview));

    const url = `${this.baseUrl}/${cuid}${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;

    return axios.get<PaymentListResponse>(url);
  }

  async recordManualPayment(
    cuid: string,
    data: FormData
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    return axios.post<{
      success: boolean;
      data: any;
    }>(`${this.baseUrl}/${cuid}/manual_entry`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      formId: "record-manual-payment",
    });
  }

  // Tenant proof of an offline payment: `receipt.file` plus amount, paidAt, bank, sender, reference
  async submitPaymentProof(
    cuid: string,
    pytuid: string,
    data: FormData
  ): Promise<{ success: boolean; data: any }> {
    return axios.post(`${this.baseUrl}/${cuid}/${pytuid}/proof`, data, {
      headers: { "Content-Type": "multipart/form-data" },
      formId: `payment-proof-${pytuid}`,
    });
  }

  // A reason is required by the API when voiding a manually recorded PAID payment
  async cancelPayment(
    cuid: string,
    pytuid: string,
    reason?: string
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    return axios.patch<{
      success: boolean;
      data: any;
    }>(`${this.baseUrl}/${cuid}/${pytuid}/cancel`, reason ? { reason } : {}, {
      formId: `cancel-payment-${pytuid}`,
    });
  }

  async refundPayment(
    cuid: string,
    pytuid: string,
    data: RefundPaymentRequest
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    return axios.post<{
      success: boolean;
      data: any;
    }>(`${this.baseUrl}/${cuid}/${pytuid}/refund`, data, {
      formId: `refund-payment-${pytuid}`,
    });
  }

  async requestInvoice(
    cuid: string,
    pytuid: string
  ): Promise<
    | { status: "ready"; url: string }
    | { status: "queued"; jobId: string | number }
  > {
    const result = await axios.post<{
      success: boolean;
      data:
        | { status: "ready"; url: string }
        | { status: "queued"; jobId: string | number };
    }>(
      `${this.baseUrl}/${cuid}/${pytuid}/invoice`,
      {},
      {
        formId: `request-invoice-${pytuid}`,
      }
    );
    return (result as any).data;
  }

  async getPayoutBalance(cuid: string): Promise<{
    success: boolean;
    data: {
      available: { amount: number; currency: string }[];
      pending: { amount: number; currency: string }[];
      instant?: InstantPayoutQuote;
    };
  }> {
    return axios.get(`${this.baseUrl}/${cuid}/payout-account/balance`);
  }

  // Pays out the whole instant-eligible balance; the server decides the amount and fee
  async requestInstantPayout(cuid: string): Promise<{
    success: boolean;
    data: {
      payoutId: string;
      amount: number;
      fee: number;
      currency: string;
      arrivalDate: string;
    };
    message?: string;
  }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/payout-account/instant-payout`,
      {},
      { formId: `instant-payout-${cuid}` }
    );
  }

  async getPayoutSchedule(cuid: string): Promise<{
    success: boolean;
    data: {
      // Stripe may still report an older daily/monthly schedule until it's saved again
      interval: "manual" | "daily" | "weekly" | "monthly";
      weeklyAnchor?: string;
      monthlyAnchor?: number;
      delayDays?: number;
    };
  }> {
    return axios.get(`${this.baseUrl}/${cuid}/payout-account/schedule`);
  }

  /** Which payout setup the account uses (stripe | paystack) and what is set up. */
  async getPayoutAccount(
    cuid: string
  ): Promise<{ success: boolean; data: IPayoutAccountInfo }> {
    return axios.get(`${this.baseUrl}/${cuid}/payout-account`);
  }

  async listPayoutBanks(
    cuid: string
  ): Promise<{ success: boolean; data: IPayoutBank[] }> {
    return axios.get(`${this.baseUrl}/${cuid}/payout-account/banks`);
  }

  /** The account holder's name, shown for the landlord to confirm. */
  async resolvePayoutBankAccount(
    cuid: string,
    data: IPayoutBankAccountInput
  ): Promise<{ success: boolean; data: { accountName: string } }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/payout-account/banks/resolve`,
      data
    );
  }

  async addPayoutBankAccount(
    cuid: string,
    data: IPayoutBankAccountInput
  ): Promise<{ success: boolean; data: unknown; message?: string }> {
    return axios.post(`${this.baseUrl}/${cuid}/payout-account/bank`, data, {
      formId: "add-payout-bank-account",
    });
  }

  /** Managers are alerted on every change, since this decides where rent goes. */
  async changePayoutBankAccount(
    cuid: string,
    data: IPayoutBankAccountInput
  ): Promise<{ success: boolean; data: unknown; message?: string }> {
    return axios.patch(`${this.baseUrl}/${cuid}/payout-account/bank`, data, {
      formId: "change-payout-bank-account",
    });
  }

  // Payouts are weekly (free) or instant (paid) — only the weekday is configurable
  async updatePayoutSchedule(
    cuid: string,
    data: { interval: "weekly"; weeklyAnchor: Weekday }
  ): Promise<{ success: boolean; data: null; message?: string }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/payout-account/schedule`,
      data,
      {
        formId: "update-payout-schedule",
      }
    );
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
        method?: "standard" | "instant";
        applicationFeeAmount?: number;
      }[];
      hasMore: boolean;
      nextCursor?: string;
    };
  }> {
    return axios.get(`${this.baseUrl}/${cuid}/payout-account/history`, params);
  }

  async payCharge(
    cuid: string,
    pytuid: string
  ): Promise<{ success: boolean; data: any }> {
    return axios.post<{ success: boolean; data: any }>(
      `${this.baseUrl}/${cuid}/${pytuid}/pay`,
      {},
      { formId: `pay-charge-${pytuid}` }
    );
  }

  /**
   * Tenant's PDF receipt for a paid charge: a signed download link when it's ready, otherwise
   * "queued" — the worker makes it and the tenant gets an `invoice` resource-event when done.
   */
  async getReceipt(
    cuid: string,
    pytuid: string
  ): Promise<{ status: "ready"; url: string } | { status: "queued" }> {
    const result = await axios.get<{
      success: boolean;
      data: { status: "ready"; url: string } | { status: "queued" };
    }>(`${this.baseUrl}/${cuid}/${pytuid}/receipt`);
    return result.data;
  }

  /** status "processing": a bank transfer (Nigerian accounts) awaiting the bank's confirmation */
  async payVendor(
    cuid: string,
    mruid: string
  ): Promise<{
    success: boolean;
    data: { status: "paid" | "processing" } | null;
    message?: string;
  }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/vendor-payout/${mruid}`,
      {},
      { formId: `pay-vendor-${mruid}` }
    );
  }

  async getPaymentStats(
    cuid: string,
    tenantUid?: string
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    return axios.get<{
      success: boolean;
      data: any;
    }>(`${this.baseUrl}/${cuid}/stats`, tenantUid ? { tenantUid } : undefined);
  }

  async getVendorEarnings(
    cuid: string,
    filters?: { page?: number; limit?: number }
  ): Promise<{
    success: boolean;
    data: {
      items: {
        invuid: string;
        pytuid?: string | null;
        mruid: string;
        title: string;
        amountInCents: number;
        currency: string;
        status: string;
        paidAt?: string;
        createdAt: string;
      }[];
      stats: {
        currency: string;
        totalPaidInCents: number;
        pendingPayoutInCents: number;
        completedJobs: number;
        expectedEarningsInCents: number;
      };
      pagination: { total: number; page: number; limit: number; pages: number };
    };
  }> {
    const params = new URLSearchParams();
    if (filters?.page) params.append("page", String(filters.page));
    if (filters?.limit) params.append("limit", String(filters.limit));
    const query = params.toString();
    return axios.get(
      `${this.baseUrl}/${cuid}/vendor-earnings${query ? `?${query}` : ""}`
    );
  }

  async releaseDeposit(
    cuid: string,
    pytuid: string,
    data: { reason?: string; isManualRelease?: boolean } = {}
  ): Promise<{ success: boolean; data: any }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/${pytuid}/release-deposit`,
      data,
      { formId: `release-deposit-${pytuid}` }
    );
  }

  // Confirms a staff manual entry, or approves / rejects a tenant's proof (reason in notes)
  async reviewPayment(
    cuid: string,
    pytuid: string,
    data: { notes?: string; decision?: "approve" | "reject" } = {}
  ): Promise<{ success: boolean; data: any }> {
    return axios.patch(`${this.baseUrl}/${cuid}/${pytuid}/review`, data, {
      formId: `review-payment-${pytuid}`,
    });
  }

  async createCardPaymentSession(
    cuid: string,
    pytuid: string,
    successUrl: string,
    cancelUrl: string
  ): Promise<{ success: boolean; data: { checkoutUrl: string } }> {
    return axios.post<{ success: boolean; data: { checkoutUrl: string } }>(
      `${this.baseUrl}/${cuid}/${pytuid}/card-checkout`,
      { successUrl, cancelUrl },
      { formId: `card-checkout-${pytuid}` }
    );
  }

  /** Records a card checkout as soon as the tenant is back, without waiting for the webhook. */
  async confirmCardCheckout(
    cuid: string,
    pytuid: string,
    reference: string
  ): Promise<{ success: boolean; data: { status: PaymentRecordStatus } }> {
    return axios.get<{
      success: boolean;
      data: { status: PaymentRecordStatus };
    }>(`${this.baseUrl}/${cuid}/${pytuid}/card-checkout/confirm`, {
      reference,
    });
  }
  async scanReceipt(
    cuid: string,
    file: File
  ): Promise<{
    success: boolean;
    data: {
      extracted: {
        amountInCents: number;
        description: string;
        vendorName?: string;
        invoiceDate?: string;
        currency: string;
        confidence: number;
      };
    };
  }> {
    const formData = new FormData();
    formData.append("receipt", file);
    return axios.post(`${this.baseUrl}/${cuid}/scan-receipt`, formData, {
      formId: "scan-receipt",
    });
  }
}

export const paymentService = new PaymentService();
