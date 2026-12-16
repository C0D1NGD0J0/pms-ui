import axios from "@configs/axios";
import { inspectionService } from "@services/inspection";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("InspectionService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("approveInspection", () => {
    it("sends PATCH request with refundAmount when provided", async () => {
      const mockResponse = { data: { success: true } };
      mockedAxios.patch.mockResolvedValue(mockResponse);

      await inspectionService.approveInspection("client-1", "ins-001", 500);

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/ins-001/approve",
        { refundAmount: 500 },
        { formId: "approve-inspection-ins-001" }
      );
    });
  });

  describe("generateReport", () => {
    it("sends includePhotos in the query string, where the API reads it", async () => {
      mockedAxios.post.mockResolvedValue({
        success: true,
        data: { status: "pending", url: "", filename: "r.pdf" },
      });

      await inspectionService.generateReport("client-1", "INS1", false);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/INS1/report",
        {},
        expect.objectContaining({ params: { includePhotos: false } })
      );
    });
  });
});
