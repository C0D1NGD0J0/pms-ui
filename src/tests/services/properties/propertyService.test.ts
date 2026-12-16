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
    it("should throw error on failure", async () => {
      mockedAxios.post.mockRejectedValue(new Error("Failed to create"));

      await expect(
        propertyService.createProperty("client-123", {})
      ).rejects.toThrow();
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
