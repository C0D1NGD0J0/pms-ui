import axios from "@configs/axios";
import { reportService } from "@services/report";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("ReportService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("generateReport", () => {
    it("sends POST request with payload and formId", async () => {
      const mockResponse = {
        success: true,
        data: { reportId: "rpt-001", status: "pending" },
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const payload = {
        period: "last_30_days" as const,
        sections: ["executive_summary" as const, "financial_overview" as const],
        propertyId: "prop-123",
      };

      const result = await reportService.generateReport("client-1", payload);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/reports/client-1/generate",
        payload,
        { formId: "generate-report" }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("getReportStatus", () => {
    it("sends GET request with cuid and reportId", async () => {
      const mockResponse = {
        success: true,
        data: {
          reportId: "rpt-001",
          status: "completed",
          presignedUrl: "https://s3.example.com/report.pdf",
        },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await reportService.getReportStatus("client-1", "rpt-001");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/reports/client-1/rpt-001/status"
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("listReports", () => {
    it("sends GET request with cuid and no filters", async () => {
      const mockResponse = {
        success: true,
        data: {
          reports: [],
          pagination: {
            total: 0,
            perPage: 10,
            totalPages: 0,
            currentPage: 1,
            hasMoreResource: false,
          },
        },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await reportService.listReports("client-1");

      expect(mockedAxios.get).toHaveBeenCalledWith("/api/v1/reports/client-1");
      expect(result).toEqual(mockResponse);
    });

    it("appends page and limit as query params when provided", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { reports: [], pagination: {} },
      });

      await reportService.listReports("client-1", { page: 2, limit: 20 });

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/reports/client-1?page=2&limit=20"
      );
    });
  });

  describe("upsertSchedule", () => {
    it("sends POST request with schedule data and formId", async () => {
      const mockResponse = {
        success: true,
        data: { scheduleId: "sched-001" },
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const payload = {
        frequency: "monthly" as const,
        sections: ["executive_summary" as const],
        emailRecipients: ["admin@test.com"],
        propertyId: "prop-123",
      };

      const result = await reportService.upsertSchedule("client-1", payload);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/reports/client-1/schedule",
        payload,
        { formId: "upsert-report-schedule" }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("getSchedule", () => {
    it("sends GET request for schedule", async () => {
      const mockResponse = {
        success: true,
        data: { _id: "sched-001", frequency: "monthly", isActive: true },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await reportService.getSchedule("client-1");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/reports/client-1/schedule"
      );
      expect(result).toEqual(mockResponse);
    });

    it("returns null data when no schedule exists", async () => {
      const mockResponse = { success: true, data: null };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await reportService.getSchedule("client-1");

      expect(result.data).toBeNull();
    });
  });

  describe("deleteSchedule", () => {
    it("sends DELETE request with formId", async () => {
      const mockResponse = {
        success: true,
        data: { deactivated: true },
      };
      mockedAxios.delete.mockResolvedValue(mockResponse);

      const result = await reportService.deleteSchedule("client-1");

      expect(mockedAxios.delete).toHaveBeenCalledWith(
        "/api/v1/reports/client-1/schedule",
        undefined,
        { formId: "delete-report-schedule" }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("deleteReport", () => {
    it("sends DELETE request with cuid, reportId, and formId", async () => {
      const mockResponse = {
        success: true,
        data: { deleted: true },
      };
      mockedAxios.delete.mockResolvedValue(mockResponse);

      const result = await reportService.deleteReport("client-1", "rpt-001");

      expect(mockedAxios.delete).toHaveBeenCalledWith(
        "/api/v1/reports/client-1/rpt-001",
        undefined,
        { formId: "delete-report" }
      );
      expect(result).toEqual(mockResponse);
    });
  });
});
