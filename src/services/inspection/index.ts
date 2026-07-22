import axios from "@configs/axios";
import {
  IListInspectionsQuery,
  IDisputeInspection,
  ICreateInspection,
  IUpdateInspection,
} from "@interfaces/inspection.interface";

class InspectionService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/inspections`;

  constructor() {}

  async listInspections(cuid: string, query?: IListInspectionsQuery) {
    try {
      const result = await axios.get(`${this.baseUrl}/${cuid}`, {
        ...this.axiosConfig,
        params: query,
      });
      return result;
    } catch (error) {
      console.error("Error listing inspections:", error);
      throw error;
    }
  }

  async getInspection(cuid: string, iuid: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/${iuid}`,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error getting inspection:", error);
      throw error;
    }
  }

  async createInspection(cuid: string, data: ICreateInspection) {
    try {
      const result = await axios.post(`${this.baseUrl}/${cuid}`, data, {
        ...this.axiosConfig,
        formId: "create-inspection",
      });
      return result;
    } catch (error) {
      console.error("Error creating inspection:", error);
      throw error;
    }
  }

  async updateInspection(cuid: string, iuid: string, data: IUpdateInspection) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${iuid}`,
        data,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error updating inspection:", error);
      throw error;
    }
  }

  async submitInspection(cuid: string, iuid: string) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${iuid}/submit`,
        {},
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error submitting inspection:", error);
      throw error;
    }
  }

  async approveInspection(cuid: string, iuid: string) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${iuid}/approve`,
        {},
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error approving inspection:", error);
      throw error;
    }
  }

  async acknowledgeInspection(cuid: string, iuid: string) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${iuid}/acknowledge`,
        {},
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error acknowledging inspection:", error);
      throw error;
    }
  }

  async disputeInspection(
    cuid: string,
    iuid: string,
    data: IDisputeInspection
  ) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${iuid}/dispute`,
        data,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error disputing inspection:", error);
      throw error;
    }
  }

  async cancelInspection(cuid: string, iuid: string) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${iuid}/cancel`,
        {},
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error cancelling inspection:", error);
      throw error;
    }
  }

  async deleteInspection(cuid: string, iuid: string) {
    try {
      const result = await axios.delete(
        `${this.baseUrl}/${cuid}/${iuid}`,
        this.axiosConfig
      );
      return result;
    } catch (error) {
      console.error("Error deleting inspection:", error);
      throw error;
    }
  }
}

export const inspectionService = new InspectionService();
