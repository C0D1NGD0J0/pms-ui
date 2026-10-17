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

  describe("getClientDetails", () => {
    it("should fetch client details successfully", async () => {
      const mockClientData = {
        cuid: mockCuid,
        displayName: "Test Company",
        email: "test@company.com",
        accountType: {
          isEnterpriseAccount: true,
          isProfessionalAccount: false,
        },
        subscription: {
          plan: "enterprise",
          status: "active",
        },
      };

      // Service returns `result.data`, so mock resolves to `{ data: mockClientData }`.
      // The service does: return result.data → returns `mockClientData`.
      const mockResolvedValue = {
        data: mockClientData,
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      const result = await clientService.getClientDetails(mockCuid);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/clients/${mockCuid}`,
        {}
      );
      expect(result).toEqual(mockClientData);
    });

    it("should throw error when fetching client details fails", async () => {
      const mockError = new Error("Network error");
      mockedAxios.get.mockRejectedValue(mockError);

      await expect(clientService.getClientDetails(mockCuid)).rejects.toThrow(
        "Network error"
      );
      expect(console.error).toHaveBeenCalledWith(
        "Error fetching client details:",
        mockError
      );
    });

    it("should handle API error response", async () => {
      const apiError = {
        response: {
          status: 404,
          data: { message: "Client not found" },
        },
      };

      mockedAxios.get.mockRejectedValue(apiError);

      await expect(
        clientService.getClientDetails(mockCuid)
      ).rejects.toMatchObject(apiError);
      expect(console.error).toHaveBeenCalled();
    });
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

    it("should update client with complete data", async () => {
      const updateData = {
        displayName: "Full Update Company",
        contactInfo: {
          phoneNumber: "+1234567890",
          email: "updated@company.com",
          website: "https://company.com",
        },
        address: {
          street: "123 Main St",
          city: "New York",
          state: "NY",
          postalCode: "10001",
          country: "USA",
        },
        identification: {
          idType: "taxId",
          idNumber: "123-45-6789",
          expiryDate: "2025-12-31",
          issuingAuthority: "IRS",
        },
        companyProfile: {
          industry: "Real Estate",
          companySize: "50-200",
          yearEstablished: 2010,
          description: "Property management company",
        } as any,
      } as any;

      const mockUpdatedData = { ...updateData, cuid: mockCuid };

      const mockResolvedValue = {
        data: {
          success: true,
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

    it("should handle validation error from API", async () => {
      const updateData: UpdateClientDetailsFormData = {
        displayName: "",
      };

      const validationError = {
        response: {
          status: 400,
          data: {
            message: "Validation failed",
            errors: ["Display name is required"],
          },
        },
      };

      mockedAxios.patch.mockRejectedValue(validationError);

      await expect(
        clientService.updateClient(mockCuid, updateData)
      ).rejects.toMatchObject(validationError);
      expect(console.error).toHaveBeenCalled();
    });

    it("should handle network timeout", async () => {
      const updateData: UpdateClientDetailsFormData = {
        displayName: "Timeout Test",
      };

      const timeoutError = new Error("timeout of 5000ms exceeded");
      mockedAxios.patch.mockRejectedValue(timeoutError);

      await expect(
        clientService.updateClient(mockCuid, updateData)
      ).rejects.toThrow("timeout");
      expect(console.error).toHaveBeenCalledWith(
        "Error updating client details:",
        timeoutError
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
