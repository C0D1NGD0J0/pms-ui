import axios from "@configs/axios";
import {
  PropertyFacilitySettingsPayload,
  FacilityMeterReadingsPayload,
  FacilityUnitChargesPayload,
  PropertyFacilitySettings,
  FacilityPropertySummary,
  FacilityMeterScanResult,
  FacilityClientSummary,
  FacilityOwnerAccount,
  FacilityLeaseAccount,
  FacilityLeaseSummary,
  FacilitySettleResult,
  FacilityMeterSheet,
  OwnedUnit,
} from "@src/interfaces";

type ApiResponse<T> = Promise<{ success: boolean; data: T; message?: string }>;

class FacilityService {
  private readonly baseUrl = `/api/v1/facility`;

  async getClientSummary(
    cuid: string,
    range?: { from?: string; to?: string }
  ): ApiResponse<FacilityClientSummary> {
    return axios.get(
      `${this.baseUrl}/${cuid}/summary${this.toRangeQuery(range)}`
    );
  }

  async getPropertySummary(
    cuid: string,
    pid: string,
    range?: { from?: string; to?: string }
  ): ApiResponse<FacilityPropertySummary> {
    return axios.get(
      `${this.baseUrl}/${cuid}/properties/${pid}/summary${this.toRangeQuery(range)}`
    );
  }

  async updatePropertySettings(
    cuid: string,
    pid: string,
    data: PropertyFacilitySettingsPayload
  ): ApiResponse<PropertyFacilitySettings> {
    return axios.put(
      `${this.baseUrl}/${cuid}/properties/${pid}/settings`,
      data,
      {
        formId: "facility-settings",
      } as any
    );
  }

  async chargeUnits(
    cuid: string,
    pid: string,
    data: FacilityUnitChargesPayload
  ): ApiResponse<{ batchId: string; count: number }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/properties/${pid}/charges`,
      data,
      {
        formId: "facility-charge-units",
      } as any
    );
  }

  async getMeterSheet(
    cuid: string,
    pid: string,
    itemKey: string
  ): ApiResponse<FacilityMeterSheet> {
    return axios.get(
      `${this.baseUrl}/${cuid}/properties/${pid}/meters?itemKey=${encodeURIComponent(itemKey)}`
    );
  }

  async scanMeter(
    cuid: string,
    pid: string,
    data: { luid: string; itemKey: string; photo: File }
  ): ApiResponse<FacilityMeterScanResult> {
    const formData = new FormData();
    formData.append("luid", data.luid);
    formData.append("itemKey", data.itemKey);
    formData.append("photo", data.photo);
    return axios.post(
      `${this.baseUrl}/${cuid}/properties/${pid}/meter-readings/scan`,
      formData,
      {
        formId: `facility-scan-${data.luid}`,
      } as any
    );
  }

  async recordMeterReadings(
    cuid: string,
    pid: string,
    data: FacilityMeterReadingsPayload
  ): ApiResponse<{ batchId: string; count: number }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/properties/${pid}/meter-readings`,
      data,
      {
        formId: "facility-meter-readings",
      } as any
    );
  }

  async getLeaseAccount(
    cuid: string,
    luid: string,
    page = 1,
    limit = 20
  ): ApiResponse<FacilityLeaseAccount> {
    return axios.get(
      `${this.baseUrl}/${cuid}/leases/${luid}/account?page=${page}&limit=${limit}`
    );
  }

  async getLeaseSummary(
    cuid: string,
    luid: string,
    range?: { from?: string; to?: string }
  ): ApiResponse<FacilityLeaseSummary> {
    return axios.get(
      `${this.baseUrl}/${cuid}/leases/${luid}/summary${this.toRangeQuery(range)}`
    );
  }

  async adjustBalance(
    cuid: string,
    luid: string,
    data: { amountInCents: number; reason: string }
  ): ApiResponse<{ balanceInCents: number }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/leases/${luid}/adjustments`,
      data,
      {
        formId: "facility-adjustment",
      } as any
    );
  }

  async settleOnMoveOut(
    cuid: string,
    luid: string
  ): ApiResponse<FacilitySettleResult> {
    return axios.post(`${this.baseUrl}/${cuid}/leases/${luid}/settle`, {});
  }

  // ── Unit owners ─────────────────────────────────────────────────────────

  async getMyOwnedUnits(cuid: string): ApiResponse<OwnedUnit[]> {
    return axios.get(`${this.baseUrl}/${cuid}/owners/mine`);
  }

  async getOwnerAccount(
    cuid: string,
    puid: string,
    page = 1,
    limit = 20
  ): ApiResponse<FacilityOwnerAccount> {
    return axios.get(
      `${this.baseUrl}/${cuid}/owners/${puid}/account?page=${page}&limit=${limit}`
    );
  }

  async getOwnerSummary(
    cuid: string,
    puid: string,
    range?: { from?: string; to?: string }
  ): ApiResponse<FacilityLeaseSummary> {
    return axios.get(
      `${this.baseUrl}/${cuid}/owners/${puid}/summary${this.toRangeQuery(range)}`
    );
  }

  private toRangeQuery(range?: { from?: string; to?: string }): string {
    const params = new URLSearchParams();
    if (range?.from) params.append("from", range.from);
    if (range?.to) params.append("to", range.to);
    return params.toString() ? `?${params.toString()}` : "";
  }
}

export const facilityService = new FacilityService();
