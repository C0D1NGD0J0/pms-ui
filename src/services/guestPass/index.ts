import axios from "@configs/axios";
import type {
  IGuestPassValidationResult,
  IGuestPassCheckInProperty,
  IValidateGuestPassDTO,
  ICreateGuestPassDTO,
  IGuestPassFilters,
  IGuestPassStats,
  IGuestPass,
} from "@interfaces/guestPass.interface";

class GuestPassService {
  private readonly baseUrl = "/api/v1/guest-passes";

  async getMyPasses(cuid: string, filters?: IGuestPassFilters) {
    const params = new URLSearchParams();
    if (filters?.status) params.append("status", filters.status);
    if (filters?.propertyId) params.append("propertyId", filters.propertyId);
    if (filters?.page) params.append("page", String(filters.page));
    if (filters?.limit) params.append("limit", String(filters.limit));

    const qs = params.toString();
    const url = `${this.baseUrl}/${cuid}${qs ? `?${qs}` : ""}`;
    return axios.get<{
      success: boolean;
      data: { passes: IGuestPass[]; pagination?: any };
    }>(url);
  }

  async getExpectedVisitors(cuid: string, filters?: IGuestPassFilters) {
    const params = new URLSearchParams();
    if (filters?.propertyId) params.append("propertyId", filters.propertyId);
    if (filters?.timeWindow) params.append("timeWindow", filters.timeWindow);
    if (filters?.page) params.append("page", String(filters.page));
    if (filters?.limit) params.append("limit", String(filters.limit));

    const qs = params.toString();
    const url = `${this.baseUrl}/${cuid}/expected${qs ? `?${qs}` : ""}`;
    return axios.get<{
      success: boolean;
      data: { passes: IGuestPass[]; pagination?: any };
    }>(url);
  }

  async getPass(cuid: string, vpuid: string) {
    return axios.get<{ success: boolean; data: IGuestPass }>(
      `${this.baseUrl}/${cuid}/${vpuid}`
    );
  }

  async getStats(cuid: string, propertyId?: string) {
    return axios.get<{ success: boolean; data: IGuestPassStats }>(
      `${this.baseUrl}/${cuid}/stats`,
      propertyId ? { propertyId } : undefined
    );
  }

  async getCheckInProperties(cuid: string) {
    return axios.get<{ success: boolean; data: IGuestPassCheckInProperty[] }>(
      `${this.baseUrl}/${cuid}/properties`
    );
  }

  async getUnacknowledgedCount(cuid: string, propertyId?: string) {
    return axios.get<{ success: boolean; data: { count: number } }>(
      `${this.baseUrl}/${cuid}/unacknowledged-count`,
      propertyId ? { propertyId } : undefined
    );
  }

  async getUnacknowledgedPasses(cuid: string, propertyId: string) {
    return axios.get<{ success: boolean; data: IGuestPass[] }>(
      `${this.baseUrl}/${cuid}/property/${propertyId}/unacknowledged`
    );
  }

  async createPass(cuid: string, data: ICreateGuestPassDTO) {
    return axios.post<{ success: boolean; data: IGuestPass; message?: string }>(
      `${this.baseUrl}/${cuid}`,
      data,
      { formId: "create-guest-pass" } as any
    );
  }

  async validateCode(cuid: string, data: IValidateGuestPassDTO) {
    return axios.post<{
      success: boolean;
      data: IGuestPassValidationResult;
      message?: string;
    }>(`${this.baseUrl}/${cuid}/validate`, data, {
      formId: "validate-guest-pass",
    } as any);
  }

  // The wrapper's delete(url, params, config) sends its 2nd arg as query params,
  // so the body must go through config.data.
  async revokePass(cuid: string, vpuid: string, reason?: string) {
    return axios.delete<{
      success: boolean;
      data: IGuestPass;
      message?: string;
    }>(`${this.baseUrl}/${cuid}/${vpuid}`, undefined, {
      data: reason ? { reason } : undefined,
      formId: `revoke-guest-pass-${vpuid}`,
    });
  }

  async acknowledgePass(cuid: string, vpuid: string) {
    return axios.patch<{
      success: boolean;
      data: IGuestPass;
      message?: string;
    }>(`${this.baseUrl}/${cuid}/${vpuid}/acknowledge`);
  }

  async bulkAcknowledge(cuid: string, passIds: string[]) {
    return axios.post<{
      success: boolean;
      data: { acknowledged: number };
      message?: string;
    }>(`${this.baseUrl}/${cuid}/bulk-acknowledge`, { passIds }, {
      formId: "bulk-acknowledge",
    } as any);
  }
}

export const guestPassService = new GuestPassService();
