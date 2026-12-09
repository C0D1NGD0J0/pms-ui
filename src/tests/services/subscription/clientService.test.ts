import axios from "@configs/axios";
import { clientService } from "@services/client";
import { UpdateClientDetailsFormData } from "@validations/client.validations";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("ClientService", () => {
  const mockCuid = "client-123";

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("updateClient", () => {
    it("should update client successfully with minimal data", async () => {
      const updateData: UpdateClientDetailsFormData = {
        displayName: "Updated Company Name",
      };

      const mockUpdatedData = {
        cuid: mockCuid,
        displayName: "Updated Company Name",
      };

      // Service returns `result.data.data`, so mock resolves to
      // `{ data: { success, data: mockUpdatedData } }`.
      // The service does: return result.data.data → returns `mockUpdatedData`.
      const mockResolvedValue = {
        data: {
          success: true,
          message: "Client updated successfully",
          data: mockUpdatedData,
        },
      };

      mockedAxios.patch.mockResolvedValue(mockResolvedValue);

      const result = await clientService.updateClient(mockCuid, updateData);

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `/api/v1/clients/${mockCuid}`,
        updateData,
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(result).toEqual(mockUpdatedData);
    });

    it("should throw error when update fails", async () => {
      const updateData: UpdateClientDetailsFormData = {
        displayName: "Test",
      };

      const mockError = new Error("Update failed");
      mockedAxios.patch.mockRejectedValue(mockError);

      await expect(
        clientService.updateClient(mockCuid, updateData)
      ).rejects.toThrow("Update failed");
      expect(console.error).toHaveBeenCalledWith(
        "Error updating client details:",
        mockError
      );
    });
  });

  describe("initiateIdentityVerification", () => {
    it("should initiate identity verification session", async () => {
      // The axios wrapper resolves with the response body
      const mockResponse = {
        success: true,
        data: { sessionId: "session-abc", url: "https://verify.example.com" },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await clientService.initiateIdentityVerification(mockCuid);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `/api/v1/clients/${mockCuid}/identity_verification/session`,
        {},
        expect.objectContaining({ formId: "identity-verification" })
      );
      expect(result).toEqual({
        sessionId: "session-abc",
        url: "https://verify.example.com",
      });
    });
  });
});
