import axios from "@configs/axios";
import { IFilteredVendorsParams } from "@src/interfaces";
import { IListResponseWithPagination } from "@interfaces/user.interface";
import type {
  IPayoutBankAccountInput,
  IPayoutAccountInfo,
  IPayoutBank,
} from "@interfaces/payment.interface";

interface VendorReviewsResponse {
  success: boolean;
  data: {
    reviews: Array<{
      title: string;
      subtitle: string;
      rating: number;
      reviewText: string;
    }>;
    averageRating: number;
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

class VendorService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/vendors`;

  constructor() {}

  async getVendorDetails(cuid: string, vuid: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/${vuid}`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching vendor details:", error);
      throw error;
    }
  }

  async getFilteredVendors(
    cuid: string,
    params?: IFilteredVendorsParams
  ): Promise<IListResponseWithPagination> {
    try {
      const queryParams = new URLSearchParams();

      if (params?.status) queryParams.append("status", params.status);
      if (params?.businessType)
        queryParams.append("businessType", params.businessType);
      if (params?.search) queryParams.append("search", params.search);
      if (params?.page) queryParams.append("page", params.page.toString());
      if (params?.limit) queryParams.append("limit", params.limit.toString());
      if (params?.sortBy) queryParams.append("sortBy", params.sortBy);
      if (params?.sort) queryParams.append("sort", params.sort);

      let url = `${this.baseUrl}/${cuid}`;
      if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }

      const result = await axios.get(url, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching filtered vendors:", error);
      throw error;
    }
  }

  async getClientVendors(cuid: string): Promise<any> {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching client vendors:", error);
      throw error;
    }
  }

  async getVendorStats(
    cuid: string,
    params?: { status?: "active" | "inactive" }
  ): Promise<any> {
    try {
      const queryParams = new URLSearchParams();

      if (params?.status) {
        queryParams.append("status", params.status);
      }

      let url = `${this.baseUrl}/${cuid}/vendors/stats`;
      if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }

      const result = await axios.get(url, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching vendor stats:", error);
      throw error;
    }
  }

  async getVendorTeamMembers(
    cuid: string,
    vuid: string,
    pagination?: IFilteredVendorsParams
  ) {
    try {
      const q = new URLSearchParams();

      if (pagination?.status) q.append("status", pagination.status);
      if (pagination?.page) q.append("page", pagination.page.toString());
      if (pagination?.limit) q.append("limit", pagination.limit.toString());
      if (pagination?.sortBy) q.append("sortBy", pagination.sortBy);
      if (pagination?.sort) q.append("sort", pagination.sort);

      let url = `${this.baseUrl}/${cuid}/${vuid}/team`;
      if (q.toString()) {
        url += `?${q.toString()}`;
      }

      const result = await axios.get(url);
      return result.data;
    } catch (error) {
      console.error("Error fetching vendor team members:", error);
      throw error;
    }
  }

  async updateVendor(cuid: string, vuid: string, data: any) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/vendor/${vuid}`,
        data,
        { ...this.axiosConfig, formId: `update-vendor-${vuid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error updating vendor:", error);
      throw error;
    }
  }

  async updateTeamMember(
    cuid: string,
    vuid: string,
    uid: string,
    data: { firstName?: string; lastName?: string; phoneNumber?: string }
  ) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${vuid}/team/${uid}`,
        data,
        { ...this.axiosConfig, formId: `update-team-member-${vuid}-${uid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error updating team member:", error);
      throw error;
    }
  }

  async toggleTeamMemberStatus(
    cuid: string,
    vuid: string,
    uid: string,
    isActive: boolean
  ) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${vuid}/team/${uid}/status`,
        { isActive },
        {
          ...this.axiosConfig,
          formId: `toggle-team-member-status-${vuid}-${uid}`,
        }
      );
      return result.data;
    } catch (error) {
      console.error("Error toggling team member status:", error);
      throw error;
    }
  }

  async initiatePayoutOnboarding(cuid: string, vuid: string) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/vendor/${vuid}/payout_account/initiate`,
        {},
        { ...this.axiosConfig, formId: `initiate-payout-onboarding-${vuid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error initiating payout onboarding:", error);
      throw error;
    }
  }

  async getPayoutOnboardingLink(
    cuid: string,
    vuid: string,
    returnUrl: string,
    refreshUrl: string
  ) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/vendor/${vuid}/payout_account/link`,
        { returnUrl, refreshUrl }
      );
      return result as { success: boolean; data: { url: string } };
    } catch (error) {
      console.error("Error getting payout onboarding link:", error);
      throw error;
    }
  }

  async getPayoutDashboardLink(cuid: string, vuid: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/vendor/${vuid}/payout_account/dashboard`
      );
      return result as { success: boolean; data: { url: string } };
    } catch (error) {
      console.error("Error getting payout dashboard link:", error);
      throw error;
    }
  }

  // ── Payout bank account (vendors of Paystack / Nigerian clients) ──────────

  /** Which payout setup applies for this client (stripe | paystack) and what is set up. */
  async getPayoutAccount(
    cuid: string,
    vuid: string
  ): Promise<{ success: boolean; data: IPayoutAccountInfo }> {
    return axios.get(`${this.baseUrl}/${cuid}/vendor/${vuid}/payout_account`);
  }

  async listPayoutBanks(
    cuid: string,
    vuid: string
  ): Promise<{ success: boolean; data: IPayoutBank[] }> {
    return axios.get(
      `${this.baseUrl}/${cuid}/vendor/${vuid}/payout_account/banks`
    );
  }

  async resolvePayoutBankAccount(
    cuid: string,
    vuid: string,
    data: IPayoutBankAccountInput
  ): Promise<{ success: boolean; data: { accountName: string } }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/vendor/${vuid}/payout_account/banks/resolve`,
      data
    );
  }

  async addPayoutBankAccount(
    cuid: string,
    vuid: string,
    data: IPayoutBankAccountInput
  ): Promise<{ success: boolean; data: unknown; message?: string }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/vendor/${vuid}/payout_account/bank`,
      data,
      {
        formId: `add-vendor-payout-bank-${vuid}`,
      }
    );
  }

  async changePayoutBankAccount(
    cuid: string,
    vuid: string,
    data: IPayoutBankAccountInput
  ): Promise<{ success: boolean; data: unknown; message?: string }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/vendor/${vuid}/payout_account/bank`,
      data,
      {
        formId: `change-vendor-payout-bank-${vuid}`,
      }
    );
  }

  async syncPayoutAccountStatus(cuid: string, vuid: string) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/vendor/${vuid}/payout_account/sync`,
        {},
        { ...this.axiosConfig, formId: `sync-payout-account-${vuid}` }
      );
      return result as {
        success: boolean;
        data: {
          isSetup: boolean;
          payoutsEnabled: boolean;
          chargesEnabled: boolean;
        };
      };
    } catch (error) {
      console.error("Error syncing payout account status:", error);
      throw error;
    }
  }
  async getVendorReviews(
    cuid: string,
    vuid: string,
    params?: { page?: number; limit?: number }
  ) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/vendor/${vuid}/reviews`,
        {
          page: params?.page || 1,
          limit: params?.limit || 10,
        },
        this.axiosConfig
      );
      return result as VendorReviewsResponse;
    } catch (error) {
      console.error("Error getting vendor reviews:", error);
      throw error;
    }
  }
}

export const vendorService = new VendorService();
