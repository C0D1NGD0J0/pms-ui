import axios from "@configs/axios";
import { buildNestedQuery } from "@utils/helpers";
import { prepareRequestData } from "@utils/formDataTransformer";
import { NestedQueryParams } from "@interfaces/common.interface";
import { UpdateClientDetailsFormData } from "@validations/client.validations";
import {
  IListResponseWithPagination,
  IFilteredTenantsParams,
  IUserRoleType,
} from "@interfaces/user.interface";
import {
  NotificationSettingsUpdate,
  INotificationSettingsView,
} from "@interfaces/notificationPreferences.interface";

/**
 * @deprecated Use NestedQueryParams with filter.role instead
 * Kept for backward compatibility
 */
export interface IFilteredUsersParams {
  type?: "employee" | "tenant" | "vendor";
  role?: IUserRoleType | IUserRoleType[];
  department?: string;
  status?: "active" | "inactive";
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sort?: "asc" | "desc";
}

class UsersService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/users`;

  constructor() {}

  async getUserEmployeeDetails(cuid: string, uid: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/${uid}`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching user details:", error);
      throw error;
    }
  }

  async getFilteredUsers(
    cuid: string,
    params?: NestedQueryParams
  ): Promise<IListResponseWithPagination> {
    try {
      const processedParams = {
        ...params,
        filter: {
          ...params?.filter,
          role: params?.filter?.role.join(",") ?? [],
        },
      };
      const queryString = buildNestedQuery(processedParams || {});
      let url = `${this.baseUrl}/${cuid}/filtered-users`;
      if (queryString) {
        url += `?${queryString}`;
      }

      const result = await axios.get(url, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching filtered users:", error);
      throw error;
    }
  }

  async getUserStats(cuid: string, params?: NestedQueryParams): Promise<any> {
    try {
      let processedParams = params;
      if (params?.filter?.role && Array.isArray(params.filter.role)) {
        processedParams = {
          ...params,
          filter: {
            ...params.filter,
            role: params.filter.role.join(","),
          },
        };
      }

      const queryString = buildNestedQuery(processedParams || {});
      let url = `${this.baseUrl}/${cuid}/users/stats`;
      if (queryString) {
        url += `?${queryString}`;
      }

      const result = await axios.get(url, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching user stats:", error);
      throw error;
    }
  }

  async getClientPropertyManagers(
    cuid: string,
    params?: {
      role?: "super-admin" | "admin" | "staff" | "manager" | "all";
      department?: "maintenance" | "operations" | "accounting" | "management";
      search?: string;
      page?: number;
      limit?: number;
    }
  ) {
    try {
      const queryParams = new URLSearchParams();
      if (params?.role) queryParams.append("role", params.role);
      if (params?.department)
        queryParams.append("department", params.department);
      if (params?.search) queryParams.append("search", params.search);
      if (params?.page) queryParams.append("page", params.page.toString());
      if (params?.limit) queryParams.append("limit", params.limit.toString());

      let url = `${this.baseUrl}/${cuid}/assignable-users`;
      if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }
      const result = await axios.get(url, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching property managers:", error);
      throw error;
    }
  }

  async getProfileDetails(cuid: string, uid: string | undefined) {
    try {
      const queryParams = new URLSearchParams();
      if (uid) queryParams.append("uid", uid);

      let url = `${this.baseUrl}/${cuid}/profile`;
      if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }

      const result = await axios.get(url, { ...this.axiosConfig });
      return result.data;
    } catch (error) {
      console.error("Error fetching user - profile details:", error);
      throw error;
    }
  }

  async updateUserProfile(
    cuid: string,
    uid: string,
    data: UpdateClientDetailsFormData | any
  ) {
    try {
      const { data: requestData, headers } = prepareRequestData(data);

      const config = {
        ...this.axiosConfig,
        formId: `update-user-profile-${uid}`,
        headers: { ...headers },
      };

      const queryParams = new URLSearchParams();
      if (uid) queryParams.append("uid", uid);

      let url = `${this.baseUrl}/${cuid}/profile`;
      if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }

      // The axios wrapper returns the body ({ success, data }); data is the saved profile
      const result = await axios.patch(url, requestData, config);
      return result.data;
    } catch (error) {
      console.error("Error updating user details:", error);
      throw error;
    }
  }

  async getTenants(
    cuid: string,
    params?: IFilteredTenantsParams
  ): Promise<IListResponseWithPagination> {
    try {
      const queryParams = new URLSearchParams();

      if (params?.status) queryParams.append("status", params.status);
      if (params?.search) queryParams.append("filter[search]", params.search);
      if (params?.page) queryParams.append("page", params.page.toString());
      if (params?.limit) queryParams.append("limit", params.limit.toString());
      if (params?.sortBy) queryParams.append("sortBy", params.sortBy);
      if (params?.sort) queryParams.append("sort", params.sort);

      let url = `${this.baseUrl}/${cuid}/filtered-tenants`;
      if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }

      const result = await axios.get(url, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching filtered tenants:", error);
      throw error;
    }
  }

  async getClientTenantDetails(cuid: string, uid: string, include?: string[]) {
    try {
      const queryParams = new URLSearchParams();
      if (include && include.length > 0) {
        queryParams.append("include", include.join(","));
      }

      let url = `${this.baseUrl}/${cuid}/tenants/${uid}/details`;
      if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }

      const result = await axios.get(url, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching tenant:", error);
      throw error;
    }
  }

  async updateTenant(cuid: string, uid: string, data: any) {
    try {
      const { data: requestData, headers } = prepareRequestData(data);
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/tenants/${uid}`,
        requestData,
        {
          ...this.axiosConfig,
          formId: `update-tenant-${uid}`,
          headers: { ...headers },
        }
      );
      return result.data;
    } catch (error) {
      console.error("Error updating tenant:", error);
      throw error;
    }
  }

  private emailChangeUrl(cuid: string, uid: string) {
    return `${this.baseUrl}/${cuid}/users/${uid}/email-change`;
  }

  async requestEmailChange(cuid: string, uid: string, newEmail: string) {
    try {
      const result = await axios.post(
        this.emailChangeUrl(cuid, uid),
        { newEmail },
        { ...this.axiosConfig, formId: `email-change-${uid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error requesting email change:", error);
      throw error;
    }
  }

  async cancelEmailChange(cuid: string, uid: string) {
    try {
      const result = await axios.delete(
        this.emailChangeUrl(cuid, uid),
        undefined,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error cancelling email change:", error);
      throw error;
    }
  }

  async deactivateTenant(cuid: string, uid: string) {
    try {
      const result = await axios.delete(
        `${this.baseUrl}/${cuid}/tenants/${uid}`,
        undefined,
        { ...this.axiosConfig, formId: `deactivate-tenant-${uid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error deactivating tenant:", error);
      throw error;
    }
  }

  async getTenantStats(cuid: string): Promise<any> {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/stats`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching tenant stats:", error);
      throw error;
    }
  }

  async getAvailableTenants(cuid: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/available-tenants`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching available tenants:", error);
      throw error;
    }
  }

  async getProfileCompletion(cuid: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/profile-completion`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching profile completion:", error);
      throw error;
    }
  }

  async removeUser(cuid: string, uid: string) {
    try {
      const result = await axios.delete(
        `${this.baseUrl}/${cuid}/${uid}`,
        undefined,
        { ...this.axiosConfig, formId: `remove-user-${uid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error removing user:", error);
      throw error;
    }
  }

  async reconnectUser(cuid: string, uid: string) {
    try {
      const result = await axios.post(
        `/api/v1/clients/${cuid}/users/${uid}/reconnect`,
        {},
        { ...this.axiosConfig, formId: `reconnect-user-${uid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error reconnecting user:", error);
      throw error;
    }
  }

  async disconnectUser(cuid: string, uid: string) {
    try {
      const result = await axios.post(
        `/api/v1/clients/${cuid}/users/${uid}/disconnect`,
        {},
        { ...this.axiosConfig, formId: `disconnect-user-${uid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error disconnecting user:", error);
      throw error;
    }
  }

  /** Admin/super-admin only. A staff member's department sets their permission grants. */
  async assignDepartment(cuid: string, uid: string, department: string) {
    try {
      const result = await axios.patch(
        `/api/v1/clients/${cuid}/users/${uid}/department`,
        { department },
        { ...this.axiosConfig, formId: `assign-department-${uid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error assigning department:", error);
      throw error;
    }
  }

  async sendPhoneVerification(cuid: string, phone: string) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/verify-phone`,
        { phoneNumber: phone },
        { ...this.axiosConfig, formId: "verify-phone" }
      );
      return result;
    } catch (error) {
      console.error("Error sending phone verification:", error);
      throw error;
    }
  }

  async confirmPhoneOTP(cuid: string, phone: string, code: string) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/confirm-otp`,
        { phoneNumber: phone, otp: code },
        { ...this.axiosConfig, formId: "confirm-otp" }
      );
      return result;
    } catch (error) {
      console.error("Error confirming phone OTP:", error);
      throw error;
    }
  }

  async getNotificationSettings(
    cuid: string
  ): Promise<INotificationSettingsView> {
    const result = await axios.get(
      `${this.baseUrl}/${cuid}/notification-preferences`,
      { ...this.axiosConfig }
    );
    return result.data;
  }

  /** Users can only change their own preferences (the API ignores other users'). */
  async updateNotificationSettings(
    cuid: string,
    notifications: NotificationSettingsUpdate
  ) {
    const result = await axios.patch(
      `${this.baseUrl}/${cuid}/profile`,
      { settings: { notifications } },
      { ...this.axiosConfig, formId: "update-notification-settings" }
    );
    return result.data;
  }

  async updateSMSConsent(cuid: string, consented: boolean) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/sms-consent`,
        { consent: consented },
        { ...this.axiosConfig, formId: "update-sms-consent" }
      );
      return result;
    } catch (error) {
      console.error("Error updating SMS consent:", error);
      throw error;
    }
  }

  async assignUserRole(cuid: string, uid: string, role: string) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/users/${uid}/roles`,
        { role },
        { ...this.axiosConfig, formId: `assign-user-role-${uid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error assigning user role:", error);
      throw error;
    }
  }
  // ── DSAR (Data Subject Access Requests) ────────────────────────

  async dsarPreflight(cuid: string, uid: string) {
    try {
      const result = await axios.get<{
        success: boolean;
        data: {
          eligible: boolean;
          blockers: Array<{
            type: string;
            message: string;
            count?: number;
          }>;
          userEmail: string;
        };
      }>(`${this.baseUrl}/${cuid}/dsar/${uid}/preflight`, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error running DSAR preflight:", error);
      throw error;
    }
  }

  async dsarExport(cuid: string, uid: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/dsar/${uid}/export`,
        undefined,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error exporting user data:", error);
      throw error;
    }
  }

  async dsarAnonymise(cuid: string, uid: string) {
    try {
      const result = await axios.delete<{
        success: boolean;
        message: string;
      }>(`${this.baseUrl}/${cuid}/dsar/${uid}/anonymise`, {
        ...this.axiosConfig,
        formId: `dsar-anonymise-${uid}`,
      });
      return result;
    } catch (error) {
      console.error("Error anonymising user data:", error);
      throw error;
    }
  }
  // ── Guided Tours ───────────────────────────────────────────────

  async completeTour(cuid: string, tourId: string) {
    try {
      await axios.post(
        `${this.baseUrl}/${cuid}/tours/complete`,
        { tourId },
        { ...this.axiosConfig, formId: `complete-tour-${tourId}` }
      );
    } catch (error) {
      console.error("Error saving tour completion:", error);
    }
  }

  async resetTours(cuid: string) {
    try {
      await axios.delete(`${this.baseUrl}/${cuid}/tours`, undefined, {
        ...this.axiosConfig,
        formId: "reset-tours",
      });
    } catch (error) {
      console.error("Error resetting tours:", error);
      throw error;
    }
  }
}

export const userService = new UsersService();
