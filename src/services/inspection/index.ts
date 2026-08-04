import axios from "@configs/axios";
import { AxiosResponse } from "axios";
import { IServerResponseWithPagination } from "@interfaces/utils.interface";
import {
  IListInspectionsQuery,
  IInspectionListItem,
  IDisputeInspection,
  ICreateInspection,
  IUpdateInspection,
  IInspection,
} from "@interfaces/inspection.interface";

type InspectionResponse = AxiosResponse<{
  success: boolean;
  data: IInspection;
  message?: string;
}>;

type InspectionListResponse = IServerResponseWithPagination<
  IInspectionListItem[]
>;

class InspectionService {
  private readonly baseUrl = `/api/v1/inspections`;

  async listInspections(
    cuid: string,
    query?: IListInspectionsQuery
  ): Promise<InspectionListResponse> {
    return axios.get(`${this.baseUrl}/${cuid}`, { params: query });
  }

  async getInspection(cuid: string, iuid: string): Promise<InspectionResponse> {
    return axios.get(`${this.baseUrl}/${cuid}/${iuid}`);
  }

  async createInspection(
    cuid: string,
    data: ICreateInspection
  ): Promise<InspectionResponse> {
    return axios.post(`${this.baseUrl}/${cuid}`, data, {
      formId: "create-inspection",
    });
  }

  async updateInspection(
    cuid: string,
    iuid: string,
    data: IUpdateInspection
  ): Promise<InspectionResponse> {
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}`, data);
  }

  async uploadMedia(
    cuid: string,
    iuid: string,
    files: File[]
  ): Promise<InspectionResponse> {
    const formData = new FormData();
    files.forEach((file) => formData.append("media", file));
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  }

  async submitInspection(
    cuid: string,
    iuid: string
  ): Promise<InspectionResponse> {
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}/submit`, {});
  }

  async approveInspection(
    cuid: string,
    iuid: string,
    refundAmount?: number
  ): Promise<InspectionResponse> {
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}/approve`, {
      ...(refundAmount !== undefined && { refundAmount }),
    });
  }

  async acknowledgeInspection(
    cuid: string,
    iuid: string
  ): Promise<InspectionResponse> {
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}/acknowledge`, {});
  }

  async disputeInspection(
    cuid: string,
    iuid: string,
    data: IDisputeInspection
  ): Promise<InspectionResponse> {
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}/dispute`, data);
  }

  async cancelInspection(
    cuid: string,
    iuid: string
  ): Promise<InspectionResponse> {
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}/cancel`, {});
  }

  async deleteInspection(cuid: string, iuid: string): Promise<AxiosResponse> {
    return axios.delete(`${this.baseUrl}/${cuid}/${iuid}`);
  }

  async addNote(
    cuid: string,
    iuid: string,
    data: { note: string; html?: string }
  ): Promise<InspectionResponse> {
    return axios.post(`${this.baseUrl}/${cuid}/${iuid}/notes`, data);
  }

  async generateReport(
    cuid: string,
    iuid: string,
    includePhotos = true
  ): Promise<
    AxiosResponse<{
      success: boolean;
      data: { url: string; filename: string; fileSize?: number };
      message?: string;
    }>
  > {
    return axios.post(`${this.baseUrl}/${cuid}/${iuid}/report`, {
      includePhotos,
    });
  }
}

export const inspectionService = new InspectionService();
