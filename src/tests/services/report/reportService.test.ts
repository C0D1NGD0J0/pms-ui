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
        pid: "PROPERTYPID1",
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
});
