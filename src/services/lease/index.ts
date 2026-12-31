import axios from "@configs/axios";
import { buildNestedQuery } from "@src/utils/helpers";
import { IServerResponse } from "@interfaces/utils.interface";
import { prepareRequestData } from "@utils/formDataTransformer";
import { NestedQueryParams } from "@src/interfaces/common.interface";
import {
  LeaseablePropertiesMetadata,
  ManualActivationPayload,
  TerminateLeasePayload,
  LeaseDetailResponse,
  LeaseListResponse,
  LeaseableProperty,
  LeaseFormValues,
  LeaseStats,
  Lease,
} from "@interfaces/lease.interface";
import type {
  SubmitRenewalRequestPayload,
  DecideRenewalRequestPayload,
  DecideRenewalRequestResult,
  SubmitVacateRequestPayload,
  DecideVacateRequestPayload,
  PendingRenewalRequest,
  PendingVacateRequest,
  ActiveOffboarding,
  OffboardingStatus,
} from "@interfaces/offboarding.interface";

class LeaseService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/leases`;
  private readonly propertyBaseUrl = `/api/v1/properties`;

  constructor() {}

  async createLease(cuid: string, leaseData: Partial<LeaseFormValues>) {
    try {
      const { data: requestData, headers } = prepareRequestData(leaseData);

      const config = {
        ...this.axiosConfig,
        formId: "create-lease",
        headers: {
          ...headers,
        },
      };

      const result = await axios.post(
        `${this.baseUrl}/${cuid}/`,
        requestData,
        config
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async updateLease(
    cuid: string,
    luid: string,
    leaseData: Partial<LeaseFormValues>
  ) {
    try {
      const { data: requestData, headers } = prepareRequestData(leaseData);

      const config = {
        ...this.axiosConfig,
        headers: {
          ...headers,
        },
        formId: `update-lease-${luid}`,
      };

      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${luid}`,
        requestData,
        config
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getLeaseByLuid(
    cuid: string,
    luid: string,
    filters?: NestedQueryParams
  ) {
    try {
      const queryString = buildNestedQuery(filters || {});
      if (!luid) {
        throw new Error("Lease Unique ID (luid) is required");
      }
      let url = `${this.baseUrl}/${cuid}/${luid}`;
      if (queryString) {
        url += `?${queryString}`;
      }
      const result = await axios.get<LeaseDetailResponse>(
        url,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      throw error;
    }
  }

  async getFilteredLeases(cuid: string, params?: NestedQueryParams) {
    try {
      const queryString = buildNestedQuery(params || {});

      let url = `${this.baseUrl}/${cuid}`;
      if (queryString) {
        url += `?${queryString}`;
      }

      return await axios.get<LeaseListResponse>(url, this.axiosConfig);
    } catch (error) {
      throw error;
    }
  }

  async getLeaseStats(cuid: string, params?: NestedQueryParams) {
    try {
      const queryString = buildNestedQuery(params || {});
      let url = `${this.baseUrl}/${cuid}/stats`;
      if (queryString) {
        url += `?${queryString}`;
      }

      const result = await axios.get<IServerResponse<LeaseStats>>(
        url,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getExpiringLeases(cuid: string, days: number = 30) {
    try {
      const result = await axios.get<IServerResponse<Lease[]>>(
        `${this.baseUrl}/${cuid}/expiring?days=${days}`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      throw error;
    }
  }

  async previewLeaseHTMLFormat(cuid: string, luid: string) {
    try {
      const result = await axios.get<IServerResponse<{ html: string }>>(
        `${this.baseUrl}/${cuid}/${luid}/preview_lease`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      throw error;
    }
  }

  async getLeaseableProperties(cuid: string, fetchUnits: boolean = false) {
    try {
      const queryString = fetchUnits ? "?fetchUnits=true" : "";
      const result = await axios.get<
        IServerResponse<{
          items: LeaseableProperty[];
          metadata: LeaseablePropertiesMetadata | null;
        }>
      >(
        `${this.propertyBaseUrl}/${cuid}/leaseable${queryString}`,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async signatureRequest(
    cuid: string,
    luid: string,
    action: "send" | "cancel"
  ) {
    try {
      const result = await axios.post<
        IServerResponse<{ success: boolean; message: string }>
      >(
        `${this.baseUrl}/${cuid}/${luid}/signature_request`,
        { action },
        { ...this.axiosConfig, formId: `signature-request-${luid}` }
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async manuallyActivateLease(
    cuid: string,
    luid: string,
    payload: ManualActivationPayload
  ) {
    try {
      const formData = new FormData();
      formData.append("signedDocument", payload.signedDocument);
      formData.append("signedDate", payload.signedDate);
      if (payload.moveInDate) formData.append("moveInDate", payload.moveInDate);
      if (payload.notes) formData.append("notes", payload.notes);
      if (payload.signedBy?.length) {
        formData.append("signedBy", JSON.stringify(payload.signedBy));
      }

      const result = await axios.post<IServerResponse<Lease>>(
        `${this.baseUrl}/${cuid}/${luid}/activate`,
        formData,
        { ...this.axiosConfig, formId: `manually-activate-lease-${luid}` }
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  // Draft or cancelled leases only; the API refuses while payments, inspections or
  // service requests on the lease are still open (errorInfo.openCases)
  async deleteLease(cuid: string, luid: string) {
    try {
      const result = await axios.delete<IServerResponse<boolean>>(
        `${this.baseUrl}/${cuid}/${luid}`,
        undefined,
        { ...this.axiosConfig, formId: `delete-lease-${luid}` }
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async terminateLease(
    cuid: string,
    luid: string,
    data: TerminateLeasePayload
  ) {
    try {
      const result = await axios.post<IServerResponse<Lease>>(
        `${this.baseUrl}/${cuid}/${luid}/terminate`,
        data,
        { ...this.axiosConfig, formId: `terminate-lease-${luid}` }
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async renewLease(cuid: string, luid: string, renewalData: any) {
    try {
      const { data: requestData, headers } = prepareRequestData(renewalData);

      const config = {
        ...this.axiosConfig,
        headers: {
          ...headers,
        },
        formId: `renew-lease-${luid}`,
      };

      const result = await axios.post(
        `${this.baseUrl}/${cuid}/${luid}/lease_renewal`,
        requestData,
        config
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getRenewalFormData(cuid: string, luid: string) {
    try {
      if (!luid) {
        throw new Error("Lease Unique ID (luid) is required");
      }
      const result = await axios.get<IServerResponse<any>>(
        `${this.baseUrl}/${cuid}/${luid}/lease_renewal`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      throw error;
    }
  }

  async approveLease(cuid: string, luid: string, notes?: string) {
    try {
      const result = await axios.post<
        IServerResponse<{ success: boolean; message: string }>
      >(
        `${this.baseUrl}/${cuid}/${luid}/approve`,
        { notes },
        { ...this.axiosConfig, formId: `approve-lease-${luid}` }
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async rejectLease(cuid: string, luid: string, reason: string) {
    try {
      const result = await axios.post<
        IServerResponse<{ success: boolean; message: string }>
      >(
        `${this.baseUrl}/${cuid}/${luid}/reject`,
        { reason },
        { ...this.axiosConfig, formId: `reject-lease-${luid}` }
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getLeaseTemplates(cuid: string) {
    try {
      const result = await axios.get<
        IServerResponse<{
          templates: Array<{
            templateType: string;
            displayName: string;
            description: string;
            category: string;
          }>;
          totalCount: number;
        }>
      >(`${this.baseUrl}/${cuid}/templates`, this.axiosConfig);
      return result.data;
    } catch (error) {
      throw error;
    }
  }
  async submitVacateRequest(
    cuid: string,
    luid: string,
    payload: SubmitVacateRequestPayload
  ) {
    try {
      const result = await axios.post<IServerResponse<Lease>>(
        `${this.baseUrl}/${cuid}/${luid}/vacate-request`,
        payload,
        {
          ...this.axiosConfig,
          formId: `submit-vacate-request-${luid}`,
        }
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async decideVacateRequest(
    cuid: string,
    luid: string,
    payload: DecideVacateRequestPayload
  ) {
    try {
      const result = await axios.patch<IServerResponse<Lease>>(
        `${this.baseUrl}/${cuid}/${luid}/vacate-request`,
        payload,
        {
          ...this.axiosConfig,
          formId: `decide-vacate-request-${luid}`,
        }
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getPendingVacateRequests(cuid: string) {
    try {
      const result = await axios.get<IServerResponse<PendingVacateRequest[]>>(
        `${this.baseUrl}/${cuid}/vacate-requests`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      throw error;
    }
  }

  async getActiveOffboardings(cuid: string) {
    try {
      const result = await axios.get<IServerResponse<ActiveOffboarding[]>>(
        `${this.baseUrl}/${cuid}/active-offboardings`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      throw error;
    }
  }

  async submitRenewalRequest(
    cuid: string,
    luid: string,
    payload: SubmitRenewalRequestPayload
  ) {
    return axios.post<IServerResponse<Lease>>(
      `${this.baseUrl}/${cuid}/${luid}/renewal-request`,
      payload,
      {
        ...this.axiosConfig,
        formId: `submit-renewal-request-${luid}`,
      }
    );
  }

  async decideRenewalRequest(
    cuid: string,
    luid: string,
    payload: DecideRenewalRequestPayload
  ) {
    return axios.patch<IServerResponse<DecideRenewalRequestResult>>(
      `${this.baseUrl}/${cuid}/${luid}/renewal-request`,
      payload,
      {
        ...this.axiosConfig,
        formId: `decide-renewal-request-${luid}`,
      }
    );
  }

  async getPendingRenewalRequests(cuid: string) {
    return axios.get<IServerResponse<PendingRenewalRequest[]>>(
      `${this.baseUrl}/${cuid}/renewal-requests`,
      this.axiosConfig
    );
  }

  async getOffboardingStatus(cuid: string, luid: string) {
    try {
      const result = await axios.get<IServerResponse<OffboardingStatus>>(
        `${this.baseUrl}/${cuid}/${luid}/offboarding-status`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      throw error;
    }
  }

  async closeAccount(cuid: string, reason?: string) {
    try {
      const result = await axios.post<{
        success: boolean;
        message: string;
        data: { message: string };
      }>(`${this.baseUrl}/${cuid}/close-account`, { reason }, this.axiosConfig);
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
      }>(`${this.baseUrl}/${cuid}/closure-preflight`, this.axiosConfig);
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
      }>(`${this.baseUrl}/${cuid}/closure-status`, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching closure status:", error);
      throw error;
    }
  }
}

export const leaseService = new LeaseService();
