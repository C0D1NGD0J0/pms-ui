import axios from "@configs/axios";
import {
  ReportStatusApiResponse,
  DeleteScheduleResponse,
  ReportGenerateResponse,
  ReportScheduleResponse,
  ScheduleUpsertResponse,
  GenerateReportPayload,
  UpsertSchedulePayload,
  DeleteReportResponse,
  ReportListResponse,
} from "@src/interfaces";

class ReportService {
  private readonly baseUrl = `/api/v1/reports`;

  async generateReport(
    cuid: string,
    data: GenerateReportPayload
  ): Promise<ReportGenerateResponse> {
    return axios.post(`${this.baseUrl}/${cuid}/generate`, data, {
      formId: "generate-report",
    });
  }

  async getReportStatus(
    cuid: string,
    reportId: string
  ): Promise<ReportStatusApiResponse> {
    return axios.get(`${this.baseUrl}/${cuid}/${reportId}/status`);
  }

  async listReports(
    cuid: string,
    filters?: { page?: number; limit?: number }
  ): Promise<ReportListResponse> {
    const params = new URLSearchParams();
    if (filters?.page) params.append("page", String(filters.page));
    if (filters?.limit) params.append("limit", String(filters.limit));

    const url = `${this.baseUrl}/${cuid}${params.toString() ? `?${params.toString()}` : ""}`;
    return axios.get(url);
  }

  async upsertSchedule(
    cuid: string,
    data: UpsertSchedulePayload
  ): Promise<ScheduleUpsertResponse> {
    return axios.post(`${this.baseUrl}/${cuid}/schedule`, data, {
      formId: "upsert-report-schedule",
    });
  }

  async getSchedule(cuid: string): Promise<ReportScheduleResponse> {
    return axios.get(`${this.baseUrl}/${cuid}/schedule`);
  }

  async deleteSchedule(cuid: string): Promise<DeleteScheduleResponse> {
    return axios.delete(`${this.baseUrl}/${cuid}/schedule`, undefined, {
      formId: "delete-report-schedule",
    });
  }

  async deleteReport(
    cuid: string,
    reportId: string
  ): Promise<DeleteReportResponse> {
    return axios.delete(`${this.baseUrl}/${cuid}/${reportId}`, undefined, {
      formId: "delete-report",
    });
  }
}

export const reportService = new ReportService();
