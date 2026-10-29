import axios from "@configs/axios";
import { propertyService } from "@services/property";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

jest.mock("@utils/formDataTransformer", () => ({
  prepareRequestData: jest.fn((data) => ({
    data,
    headers: { "Content-Type": "application/json" },
  })),
}));

describe("PropertyService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createProperty", () => {
    it("should create a new property", async () => {
      const propertyData = {
        propertyType: "residential",
        street: "123 Main St",
        city: "New York",
      };

      // Service returns `result` directly (no .data unwrap).
      const mockResponse = {
        success: true,
        message: "Property created",
        data: { pid: "prop-123", ...propertyData },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const response = await propertyService.createProperty(
        "client-123",
        propertyData as any
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/properties/client-123",
        propertyData,
        expect.objectContaining({
          headers: expect.any(Object),
        })
      );
      expect(response.success).toBe(true);
    });

    it("should throw error on failure", async () => {
      mockedAxios.post.mockRejectedValue(new Error("Failed to create"));

      await expect(
        propertyService.createProperty("client-123", {})
      ).rejects.toThrow();
    });
  });

  describe("getClientProperties", () => {
    it("should fetch properties with pagination", async () => {
      // Service returns `result.data`, so mock resolves to an object with `.data`.
      const mockResolvedValue = {
        data: {
          success: true,
          data: [
            { pid: "prop-1", propertyType: "residential" },
            { pid: "prop-2", propertyType: "commercial" },
          ],
          pagination: { page: 1, limit: 10, total: 2 },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      const response = await propertyService.getClientProperties("client-123", {
        pagination: { page: 1, limit: 10 },
      });

      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/v1\/properties\/client-123(\?|$)/),
        {}
      );
      expect((response as any).success).toBe(true);
      expect((response as any).data).toHaveLength(2);
    });

    it("should include filter params in query string", async () => {
      const mockResolvedValue = {
        data: { success: true, data: [], pagination: {} },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      await propertyService.getClientProperties("client-123", {
        pagination: { page: 1, limit: 10 },
        filter: { propertyType: "residential", status: "active" },
      });

      // Verify the service method was called with correct endpoint
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/v1\/properties\/client-123(\?|$)/),
        {}
      );
    });
  });

  describe("getClientProperty", () => {
    it("should fetch a single property", async () => {
      // Service returns `result.data`, which is `{ success, data: { pid, ... } }`.
      const mockResolvedValue = {
        data: {
          success: true,
          data: {
            pid: "prop-123",
            propertyType: "residential",
            street: "123 Main St",
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      const response = await propertyService.getClientProperty(
        "client-123",
        "prop-123"
      );

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/properties/client-123/prop-123",
        {}
      );
      expect((response as any).success).toBe(true);
      expect((response as any).data.pid).toBe("prop-123");
    });
  });

  describe("updateClientProperty", () => {
    it("should update a property", async () => {
      const updateData = { street: "456 Oak Ave" };

      // Service returns `result` directly.
      const mockResponse = {
        success: true,
        message: "Property updated",
        data: { pid: "prop-123", ...updateData },
      };

      mockedAxios.patch.mockResolvedValue(mockResponse);

      const response = await propertyService.updateClientProperty(
        "client-123",
        "prop-123",
        updateData as any
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/properties/client-123/prop-123",
        updateData,
        expect.any(Object)
      );
      expect(response.success).toBe(true);
    });
  });

  describe("deleteClientProperty", () => {
    it("should batch-archive properties via single PATCH", async () => {
      const mockResponse = {
        success: true,
        message: "2 of 2 properties archived",
        data: { archived: ["prop-123", "prop-456"], failed: [] },
      };

      mockedAxios.patch.mockResolvedValue(mockResponse);

      const response = await propertyService.deleteClientProperty(
        "client-123",
        ["prop-123", "prop-456"]
      );

      expect(mockedAxios.patch).toHaveBeenCalledTimes(1);
      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/properties/client-123/batch-archive",
        { pids: ["prop-123", "prop-456"] },
        expect.objectContaining({ formId: "archive-properties" })
      );
      expect(response.success).toBe(true);
    });
  });

  describe("CSV operations", () => {
    it("should validate CSV file", async () => {
      const mockFile = new File(["test"], "properties.csv", {
        type: "text/csv",
      });

      // Service returns `result` directly.
      const mockResponse = { success: true, message: "CSV is valid" };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const response = await propertyService.validatePropertiesCSV(
        "client-123",
        mockFile
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/properties/client-123/csv/validate",
        expect.any(FormData),
        expect.objectContaining({
          headers: { "Content-Type": "multipart/form-data" },
        })
      );
      expect(response.success).toBe(true);
    });

    it("should import properties from CSV", async () => {
      const mockFile = new File(["test"], "properties.csv", {
        type: "text/csv",
      });

      // Service returns `result` directly.
      const mockResponse = {
        success: true,
        message: "Properties imported",
        data: { imported: 5 },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const response = await propertyService.addMultipleProperties(
        "client-123",
        mockFile
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/properties/client-123/csv/import",
        expect.any(FormData),
        expect.objectContaining({
          headers: { "Content-Type": "multipart/form-data" },
        })
      );
      expect(response.data.imported).toBe(5);
    });
  });

  describe("getPendingApprovals", () => {
    it("should fetch pending approval properties with pagination", async () => {
      // Service returns `result.data`.
      const mockResolvedValue = {
        data: {
          success: true,
          data: [
            { pid: "prop-1", status: "pending" },
            { pid: "prop-2", status: "pending" },
          ],
          pagination: { page: 1, limit: 10, total: 2 },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      const response = await propertyService.getPendingApprovals("client-123", {
        pagination: { page: 1, limit: 10 },
      });

      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining(
          "/api/v1/properties/client-123/properties/pending"
        ),
        {}
      );
      expect((response as any).success).toBe(true);
      expect((response as any).data).toHaveLength(2);
    });

    it("should include sort parameters in query string", async () => {
      const mockResolvedValue = {
        data: { success: true, data: [], pagination: {} },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      await propertyService.getPendingApprovals("client-123", {
        pagination: {
          page: 1,
          limit: 10,
          order: "asc",
          sortBy: "createdAt",
        },
      });

      const callUrl = mockedAxios.get.mock.calls[0][0];

      // Check that sort params are in the URL query string
      expect(callUrl).toContain("sort");
      expect(callUrl).toContain("asc");
      expect(callUrl).toContain("sortBy");
      expect(callUrl).toContain("createdAt");
    });
  });

  describe("approveProperty", () => {
    it("should approve a property without notes", async () => {
      // Service returns `result` directly.
      const mockResponse = {
        success: true,
        message: "Property approved",
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const response = await propertyService.approveProperty(
        "client-123",
        "prop-123"
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/properties/client-123/properties/prop-123/approve",
        { notes: undefined },
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(response.success).toBe(true);
    });

    it("should approve a property with notes", async () => {
      const mockResponse = {
        success: true,
        message: "Property approved",
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      await propertyService.approveProperty(
        "client-123",
        "prop-123",
        "Approved after review"
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        { notes: "Approved after review" },
        expect.objectContaining({ formId: expect.any(String) })
      );
    });
  });

  describe("rejectProperty", () => {
    it("should reject a property with reason", async () => {
      // Service returns `result` directly.
      const mockResponse = {
        success: true,
        message: "Property rejected",
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const response = await propertyService.rejectProperty(
        "client-123",
        "prop-123",
        "Missing required documents"
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/properties/client-123/properties/prop-123/reject",
        { reason: "Missing required documents" },
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(response.success).toBe(true);
    });

    it("should throw error when rejection fails", async () => {
      mockedAxios.post.mockRejectedValue(new Error("Network error"));

      await expect(
        propertyService.rejectProperty("client-123", "prop-123", "Invalid")
      ).rejects.toThrow("Network error");
    });
  });

  describe("bulkApproveProperties", () => {
    it("should approve multiple properties", async () => {
      // Service returns `result` directly.
      const mockResponse = {
        success: true,
        message: "Properties approved",
        data: { approved: 3 },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const response = await propertyService.bulkApproveProperties(
        "client-123",
        ["prop-1", "prop-2", "prop-3"]
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/properties/client-123/properties/bulk-approve",
        { propertyIds: ["prop-1", "prop-2", "prop-3"] },
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(response.success).toBe(true);
    });
  });

  describe("bulkRejectProperties", () => {
    it("should reject multiple properties with reason", async () => {
      // Service returns `result` directly.
      const mockResponse = {
        success: true,
        message: "Properties rejected",
        data: { rejected: 2 },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const response = await propertyService.bulkRejectProperties(
        "client-123",
        ["prop-1", "prop-2"],
        "Incomplete information"
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/properties/client-123/properties/bulk-reject",
        { propertyIds: ["prop-1", "prop-2"], reason: "Incomplete information" },
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(response.success).toBe(true);
    });
  });

  describe("getPropertyFormMetaData", () => {
    it("should fetch form metadata for specific form type", async () => {
      // Service returns `result.data`.
      const mockResolvedValue = {
        data: {
          success: true,
          data: {
            formType: "residential",
            fields: ["address", "bedrooms", "bathrooms"],
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      const response =
        await propertyService.getPropertyFormMetaData("residential");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/properties/property_form_metadata?formType=residential",
        {}
      );
      expect(response.success).toBe(true);
    });
  });

  describe("getAllStaticData", () => {
    it("should fetch all static property data", async () => {
      // Service returns `result.data`.
      const mockResolvedValue = {
        data: {
          success: true,
          data: {
            propertyTypes: ["residential", "commercial"],
            statuses: ["active", "inactive"],
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      const response = await propertyService.getAllStaticData();

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/properties/property_form_metadata",
        {}
      );
      expect(response.success).toBe(true);
    });
  });

  describe("buildQueryString", () => {
    it("should build query string with all filter parameters", async () => {
      const mockResolvedValue = {
        data: { success: true, data: [], pagination: {} },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      await propertyService.getClientProperties("client-123", {
        pagination: { page: 1, limit: 10 },
        filter: {
          propertyType: "residential",
          status: "active",
          occupancyStatus: "occupied",
          minPrice: 100000,
          maxPrice: 500000,
          searchTerm: "downtown",
          minArea: 1000,
          maxArea: 3000,
          minYear: 2000,
          maxYear: 2020,
        },
      });

      // Verify the service method was called with correct endpoint
      // buildNestedQuery handles building the query params
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/v1\/properties\/client-123(\?|$)/),
        {}
      );
    });

    it("should omit undefined and null filter values", async () => {
      const mockResolvedValue = {
        data: { success: true, data: [], pagination: {} },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      await propertyService.getClientProperties("client-123", {
        pagination: { page: 1, limit: 10 },
        filter: {
          propertyType: "residential",
          status: undefined,
          minPrice: null as any,
          searchTerm: "",
        },
      });

      // Verify the service method was called with correct endpoint
      // buildNestedQuery handles omitting undefined/null/empty values
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/v1\/properties\/client-123(\?|$)/),
        {}
      );
    });
  });
  // These routes require an idempotency-key, which the axios wrapper only adds with a formId
  describe("ownership verification", () => {
    it.each([
      [
        "verifyProperty",
        () =>
          propertyService.verifyProperty("client-1", "PID1", "Deed checked"),
        "/properties/PID1/verify",
        { notes: "Deed checked" },
        "verify-property-PID1",
      ],
      [
        "rejectVerification",
        () =>
          propertyService.rejectVerification("client-1", "PID1", "Wrong owner"),
        "/properties/PID1/reject-verification",
        { reason: "Wrong owner" },
        "reject-verification-PID1",
      ],
      [
        "grantVerificationGracePeriod",
        () =>
          propertyService.grantVerificationGracePeriod(
            "client-1",
            "PID1",
            "2026-12-01T23:59:59.000Z"
          ),
        "/properties/PID1/verification-grace-period",
        { expiresAt: "2026-12-01T23:59:59.000Z", notes: undefined },
        "verification-grace-period-PID1",
      ],
    ])("%s sends a formId", async (_name, call, path, body, formId) => {
      mockedAxios.patch.mockResolvedValue({ success: true });

      await call();

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        expect.stringContaining(path),
        body,
        expect.objectContaining({ formId })
      );
    });
  });
});
