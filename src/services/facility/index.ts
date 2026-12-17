import axios from "@configs/axios";
import {
  PropertyFacilitySettingsPayload,
  FacilityMeterReadingsPayload,
  FacilityOwnerBillingPayload,
  FacilityUnitChargesPayload,
  PropertyFacilitySettings,
  FacilityPropertySummary,
  FacilityMeterScanResult,
  FacilityClientSummary,
  FacilityWalletTarget,
  FacilityOwnerAccount,
  FacilityLeaseAccount,
  FacilityLeaseSummary,
  FacilitySettleResult,
  FacilityChargeRound,
  FacilityMeterSheet,
  FacilityUnitOwner,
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

  async listChargeRounds(
    cuid: string,
    pid: string
  ): ApiResponse<FacilityChargeRound[]> {
    return axios.get(`${this.baseUrl}/${cuid}/properties/${pid}/charges`);
  }

  async replaceChargeRound(
    cuid: string,
    pid: string,
    batchId: string,
    data: FacilityUnitChargesPayload
  ): ApiResponse<{ batchId: string; count: number }> {
    return axios.put(
      `${this.baseUrl}/${cuid}/properties/${pid}/charges/${batchId}`,
      data,
      { formId: "facility-charge-units" } as any
    );
  }

  async deleteChargeRound(
    cuid: string,
    pid: string,
    batchId: string
  ): ApiResponse<void> {
    return axios.delete(
      `${this.baseUrl}/${cuid}/properties/${pid}/charges/${batchId}`
    );
  }

  async sendTopUpReminder(
    cuid: string,
    pid: string,
    accountId: string
  ): ApiResponse<{ sent: boolean }> {
    return axios.post(`${this.baseUrl}/${cuid}/properties/${pid}/reminders`, {
      accountId,
    });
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
    data: { accountId: string; itemKey: string; photo: File }
  ): ApiResponse<FacilityMeterScanResult> {
    const formData = new FormData();
    formData.append("accountId", data.accountId);
    formData.append("itemKey", data.itemKey);
    formData.append("photo", data.photo);
    return axios.post(
      `${this.baseUrl}/${cuid}/properties/${pid}/meter-readings/scan`,
      formData,
      {
        formId: `facility-scan-${data.accountId}`,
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

  /** Manager correction on a lease wallet ({ luid }) or an owner's wallet ({ puid }). */
  async adjustBalance(
    cuid: string,
    wallet: FacilityWalletTarget,
    data: { amountInCents: number; reason: string }
  ): ApiResponse<{ balanceInCents: number }> {
    return axios.post(`${this.walletPath(cuid, wallet)}/adjustments`, data, {
      formId: "facility-adjustment",
    } as any);
  }

  /** Lease move-out, or an owner whose billing has been switched off. */
  async settleWallet(
    cuid: string,
    wallet: FacilityWalletTarget
  ): ApiResponse<FacilitySettleResult> {
    return axios.post(`${this.walletPath(cuid, wallet)}/settle`, {});
  }

  private walletPath(cuid: string, wallet: FacilityWalletTarget): string {
    return "luid" in wallet
      ? `${this.baseUrl}/${cuid}/leases/${wallet.luid}`
      : `${this.baseUrl}/${cuid}/owners/${wallet.puid}`;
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

  /** A unit's outside owner and billing settings, for staff (works before billing is on). */
  async getUnitOwner(
    cuid: string,
    puid: string
  ): ApiResponse<FacilityUnitOwner> {
    return axios.get(`${this.baseUrl}/${cuid}/units/${puid}/owner`);
  }

  async updateOwnerBilling(
    cuid: string,
    puid: string,
    data: FacilityOwnerBillingPayload
  ): ApiResponse<FacilityUnitOwner["facility"]> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/units/${puid}/owner-billing`,
      data,
      {
        formId: "facility-owner-billing",
      } as any
    );
  }

  /** The PM's own on/off for the facility wallet (account settings). */
  async updateClientSetting(
    cuid: string,
    enabled: boolean
  ): ApiResponse<{ enabled: boolean }> {
    return axios.patch(`${this.baseUrl}/${cuid}/client-setting`, { enabled });
  }

  private toRangeQuery(range?: { from?: string; to?: string }): string {
    const params = new URLSearchParams();
    if (range?.from) params.append("from", range.from);
    if (range?.to) params.append("to", range.to);
    return params.toString() ? `?${params.toString()}` : "";
  }
}

export const facilityService = new FacilityService();
