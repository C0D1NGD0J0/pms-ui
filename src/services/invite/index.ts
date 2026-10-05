import axios from "@configs/axios";
import { buildNestedQuery } from "@utils/helpers";
import { withErrorHandling } from "@utils/serviceHelper";
import { NestedQueryParams } from "@interfaces/common.interface";
import { AccountSetupFormValues } from "@src/validations/invitation.validations";
import {
  CsvImportFieldsResponse,
  CsvJobStartResult,
} from "@interfaces/csv.interface";
import {
  IInvitationAcceptResponse,
  IResendInvitationData,
  IInvitationTableData,
  IInvitationFormData,
  IInvitationStats,
  IUserRole,
} from "@src/interfaces/invitation.interface";

class InvitationService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/invites`;

  constructor() {}

  async sendInvite(cuid: string, inviteData: Partial<IInvitationFormData>) {
    return withErrorHandling(async () => {
      const response = await axios.post(`${this.baseUrl}/${cuid}`, inviteData, {
        ...this.axiosConfig,
        formId: "send-invitation",
      });
      return response.data;
    }, "sendInvite");
  }

  async updateInvitation(
    cuid: string,
    iuid: string,
    inviteData: Partial<IInvitationFormData>
  ) {
    return withErrorHandling(async () => {
      const response = await axios.patch(
        `${this.baseUrl}/${cuid}/${iuid}`,
        inviteData,
        { ...this.axiosConfig, formId: `update-invitation-${iuid}` }
      );
      return response.data;
    }, "updateInvitation");
  }

  async validateInvitationToken(cuid: string, token: string) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/${cuid}/validate_token?token=${token}`,
        this.axiosConfig
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  async acceptInvitation(
    cuid: string,
    acceptData: AccountSetupFormValues
  ): Promise<IInvitationAcceptResponse> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/${cuid}/accept/${acceptData.token}`,
        acceptData,
        { ...this.axiosConfig, formId: "accept_invitation" }
      );

      return response.data;
    } catch (error) {
      console.error("Error accepting invitation:", error);
      throw error;
    }
  }

  async declineInvitation(
    cuid: string,
    data: { token: string; reason?: string }
  ): Promise<IInvitationAcceptResponse> {
    try {
      const response = await axios.patch(
        `${this.baseUrl}/${cuid}/decline/${data.token}`,
        data,
        { ...this.axiosConfig, formId: "decline_invitation" }
      );

      return response.data;
    } catch (error) {
      console.error("Error declining invitation:", error);
      throw error;
    }
  }

  async getInvitations(cuid: string, params?: NestedQueryParams) {
    try {
      const queryString = buildNestedQuery(params || {});
      let url = `${this.baseUrl}/clients/${cuid}`;
      if (queryString) {
        url += `?${queryString}`;
      }

      const response = await axios.get(url, this.axiosConfig);
      return response;
    } catch (error) {
      console.error("Error fetching invitations:", error);
      throw error;
    }
  }

  async getInvitationStats(cuid: string): Promise<IInvitationStats> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/clients/${cuid}/stats`,
        this.axiosConfig
      );
      return response.data;
    } catch (error) {
      console.error("Error fetching invitation stats:", error);
      throw error;
    }
  }

  async getInvitationById(iuid: string): Promise<IInvitationTableData> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/${iuid}`,
        this.axiosConfig
      );
      return response.data;
    } catch (error) {
      console.error("Error fetching invitation by ID:", error);
      throw error;
    }
  }

  async revokeInvitation(
    cuid: string,
    iuid: string,
    revokeData: { reason?: string }
  ) {
    try {
      const response = await axios.patch(
        `${this.baseUrl}/${cuid}/revoke/${iuid}`,
        revokeData,
        { ...this.axiosConfig, formId: `revoke-invitation-${iuid}` }
      );
      return response.data;
    } catch (error) {
      console.error("Error revoking invitation:", error);
      throw error;
    }
  }

  async resendInvitation(
    cuid: string,
    iuid: string,
    resendData: IResendInvitationData
  ) {
    try {
      const response = await axios.patch(
        `${this.baseUrl}/${cuid}/resend/${iuid}`,
        resendData,
        { ...this.axiosConfig, formId: `resend-invitation-${iuid}` }
      );
      return response.data;
    } catch (error) {
      console.error("Error resending invitation:", error);
      throw error;
    }
  }

  async getInvitationsByEmail(email: string) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/by-email/${email}`,
        this.axiosConfig
      );
      return response.data;
    } catch (error) {
      console.error("Error fetching invitations by email:", error);
      throw error;
    }
  }

  private buildCsvFormData(
    csvFile: File,
    columnMapping?: Record<string, string>
  ) {
    const formData = new FormData();
    formData.append("csv_file", csvFile);
    if (columnMapping) {
      formData.append("columnMapping", JSON.stringify(columnMapping));
    }
    return formData;
  }

  // The axios wrapper already returns the response body ({ success, data: { processId }, message })
  async validateInvitationCsv(
    cuid: string,
    csvFile: File,
    columnMapping?: Record<string, string>
  ): Promise<CsvJobStartResult> {
    return withErrorHandling(
      () =>
        axios.post(
          `${this.baseUrl}/${cuid}/csv/validate`,
          this.buildCsvFormData(csvFile, columnMapping),
          {
            ...this.axiosConfig,
            headers: { "Content-Type": "multipart/form-data" },
            formId: "validate_invitation_csv",
          }
        ),
      "validateInvitationCsv"
    );
  }

  async importInvitationsFromCsv(
    cuid: string,
    csvFile: File,
    columnMapping?: Record<string, string>
  ): Promise<CsvJobStartResult> {
    return withErrorHandling(
      () =>
        axios.post(
          `${this.baseUrl}/${cuid}/csv/import`,
          this.buildCsvFormData(csvFile, columnMapping),
          {
            ...this.axiosConfig,
            headers: { "Content-Type": "multipart/form-data" },
            formId: "import_invitation_csv",
          }
        ),
      "importInvitationsFromCsv"
    );
  }

  async getCsvImportFields(cuid: string): Promise<CsvImportFieldsResponse> {
    return withErrorHandling(async () => {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/csv/import-fields`
      );
      return result.data;
    }, "getCsvImportFields");
  }

  /**
   * Process pending invitations for a client with optional filters
   */
  async processPendingInvitations(
    cuid: string,
    query?: { role?: IUserRole; limit?: number }
  ) {
    try {
      const response = await axios.patch(
        `${this.baseUrl}/${cuid}/process-pending`,
        {},
        {
          ...this.axiosConfig,
          params: query,
          formId: "process_pending_invitations",
        }
      );
      return response.data;
    } catch (error) {
      console.error("Error processing pending invitations:", error);
      throw error;
    }
  }
}

export const invitationService = new InvitationService();
