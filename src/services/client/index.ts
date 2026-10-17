import axios from "@configs/axios";
import { ITenantFeatureSettings } from "@interfaces/client.interface";
import { UpdateClientDetailsFormData } from "@validations/client.validations";

class ClientService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/clients`;

  constructor() {}

  async getClientDetails(cuid: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}`,
        this.axiosConfig
      );

      return result.data;
    } catch (error) {
      console.error("Error fetching client details:", error);
      throw error;
    }
  }

  async updateClient(
    cuid: string,
    data: UpdateClientDetailsFormData,
    formId = "update-client-details"
  ) {
    try {
      const result = await axios.patch(`${this.baseUrl}/${cuid}`, data, {
        ...this.axiosConfig,
        formId,
      });
      return result.data.data;
    } catch (error) {
      console.error("Error updating client details:", error);
      throw error;
    }
  }

  async verifyAccount(cuid: string) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/verify-account`,
        {},
        { ...this.axiosConfig, formId: "verify-client-account" }
      );
      return result.data;
    } catch (error) {
      console.error("Error verifying account:", error);
      throw error;
    }
  }

  async updateTenantFeatures(
    cuid: string,
    features: Partial<ITenantFeatureSettings>
  ) {
    const result = await axios.patch(
      `${this.baseUrl}/${cuid}/settings/tenant-features`,
      features,
      { ...this.axiosConfig, formId: "update-tenant-features" }
    );
    return result.data;
  }

  async initiateIdentityVerification(cuid: string) {
    const result = await axios.post(
      `${this.baseUrl}/${cuid}/identity_verification/session`,
      {},
      { ...this.axiosConfig, formId: "identity-verification" }
    );
    // The wrapper already returns the response body ({ success, data }); hand back the session
    return result.data as { url: string; sessionId: string };
  }

  async updatePaymentSettings(
    cuid: string,
    data: { requireDepositRefundApproval: boolean }
  ) {
    const result = await axios.patch(
      `${this.baseUrl}/${cuid}`,
      { settings: data },
      { ...this.axiosConfig, formId: "update-payment-settings" }
    );
    return result.data;
  }
}

export const clientService = new ClientService();
