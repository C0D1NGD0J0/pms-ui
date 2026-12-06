import axios from "@configs/axios";
import { inspectionService } from "@services/inspection";
import { InspectionType } from "@interfaces/inspection.interface";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("InspectionService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("listInspections", () => {
    it("sends GET request with cuid and query params", async () => {
      const mockResponse = {
        data: { items: [], pagination: { total: 0, page: 1, limit: 10 } },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const query = { page: 1, limit: 10, type: InspectionType.MOVE_IN };
      const result = await inspectionService.listInspections("client-1", query);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1",
        query
      );
      expect(result).toEqual(mockResponse);
    });

    it("sends GET request without query params when omitted", async () => {
      mockedAxios.get.mockResolvedValue({ data: [] });

      await inspectionService.listInspections("client-1");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1",
        undefined
      );
    });
  });

  describe("getInspection", () => {
    it("sends GET request with cuid and iuid", async () => {
      const mockResponse = {
        data: { success: true, data: { iuid: "ins-001" } },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await inspectionService.getInspection(
        "client-1",
        "ins-001"
      );

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/ins-001"
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("createInspection", () => {
    it("sends POST request with inspection data and formId", async () => {
      const mockResponse = {
        data: { success: true, data: { iuid: "ins-new" } },
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const createData = {
        type: InspectionType.MOVE_IN,
        leaseId: "lease-1",
        scheduledDate: "2026-08-01T10:00:00Z",
      };

      const result = await inspectionService.createInspection(
        "client-1",
        createData as any
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1",
        createData,
        { formId: "create-inspection" }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("updateInspection", () => {
    it("sends PATCH request with cuid, iuid, and update data", async () => {
      const mockResponse = {
        data: { success: true, data: { iuid: "ins-001" } },
      };
      mockedAxios.patch.mockResolvedValue(mockResponse);

      const updateData = { rooms: [], overallCondition: "good" };

      const result = await inspectionService.updateInspection(
        "client-1",
        "ins-001",
        updateData as any
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/ins-001",
        updateData,
        { formId: "update-inspection-ins-001" }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("uploadMedia", () => {
    it("sends PATCH request with FormData and multipart headers", async () => {
      const mockResponse = {
        data: { success: true, data: { iuid: "ins-001" } },
      };
      mockedAxios.patch.mockResolvedValue(mockResponse);

      const files = [
        {
          roomIndex: 0,
          file: new File(["content1"], "photo1.jpg", { type: "image/jpeg" }),
        },
        {
          roomIndex: 0,
          file: new File(["content2"], "photo2.jpg", { type: "image/jpeg" }),
        },
      ];

      const result = await inspectionService.uploadMedia(
        "client-1",
        "ins-001",
        files
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/ins-001",
        expect.any(FormData),
        { formId: "upload-inspection-media-ins-001" }
      );
      expect(result).toEqual(mockResponse);

      const formData = mockedAxios.patch.mock.calls[0][1] as FormData;
      const entries = Array.from(formData.entries());
      expect(entries).toHaveLength(2);
      expect(entries[0][0]).toBe("rooms[0][media][0][file]");
      expect(entries[1][0]).toBe("rooms[0][media][1][file]");
    });
  });

  describe("submitInspection", () => {
    it("sends PATCH request to submit endpoint", async () => {
      const mockResponse = {
        data: { success: true, data: { iuid: "ins-001" } },
      };
      mockedAxios.patch.mockResolvedValue(mockResponse);

      const result = await inspectionService.submitInspection(
        "client-1",
        "ins-001"
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/ins-001/submit",
        {},
        { formId: "submit-inspection-ins-001" }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("approveInspection", () => {
    it("sends PATCH request to approve endpoint without refund", async () => {
      const mockResponse = { data: { success: true } };
      mockedAxios.patch.mockResolvedValue(mockResponse);

      await inspectionService.approveInspection("client-1", "ins-001");

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/ins-001/approve",
        {},
        { formId: "approve-inspection-ins-001" }
      );
    });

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

  describe("acknowledgeInspection", () => {
    it("sends PATCH request to acknowledge endpoint", async () => {
      const mockResponse = { data: { success: true } };
      mockedAxios.patch.mockResolvedValue(mockResponse);

      await inspectionService.acknowledgeInspection("client-1", "ins-001");

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/ins-001/acknowledge",
        {},
        { formId: "acknowledge-inspection-ins-001" }
      );
    });
  });

  describe("disputeInspection", () => {
    it("sends PATCH request with dispute data", async () => {
      const mockResponse = { data: { success: true } };
      mockedAxios.patch.mockResolvedValue(mockResponse);

      const disputeData = {
        disputeNotes: {
          text: "I disagree with the kitchen rating",
          html: "I disagree with the kitchen rating",
        },
      };

      await inspectionService.disputeInspection(
        "client-1",
        "ins-001",
        disputeData
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/ins-001/dispute",
        disputeData,
        { formId: "dispute-inspection-ins-001" }
      );
    });
  });

  describe("cancelInspection", () => {
    it("sends PATCH request to cancel endpoint", async () => {
      const mockResponse = { data: { success: true } };
      mockedAxios.patch.mockResolvedValue(mockResponse);

      await inspectionService.cancelInspection("client-1", "ins-001");

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/ins-001/cancel",
        {},
        { formId: "cancel-inspection-ins-001" }
      );
    });
  });

  describe("deleteInspection", () => {
    it("sends DELETE request with cuid and iuid", async () => {
      const mockResponse = { data: { success: true } };
      mockedAxios.delete.mockResolvedValue(mockResponse);

      const result = await inspectionService.deleteInspection(
        "client-1",
        "ins-001"
      );

      expect(mockedAxios.delete).toHaveBeenCalledWith(
        "/api/v1/inspections/client-1/ins-001",
        undefined,
        { formId: "delete-inspection-ins-001" }
      );
      expect(result).toEqual(mockResponse);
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
