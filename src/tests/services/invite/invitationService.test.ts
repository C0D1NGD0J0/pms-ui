import axios from "@configs/axios";
import { UserRole } from "@utils/permissions";
import { invitationService } from "@services/invite";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

jest.mock("@utils/serviceHelper", () => ({
  withErrorHandling: jest.fn((fn) => fn()),
}));

describe("InvitationService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("sendInvite", () => {
    it("should send an invitation", async () => {
      const inviteData = {
        inviteeEmail: "newuser@example.com",
        role: "staff" as unknown as UserRole,
        personalInfo: {
          firstName: "John",
          lastName: "Doe",
        },
      };

      const mockResponse = {
        data: {
          success: true,
          message: "Invitation sent",
          data: { iuid: "invite-123", ...inviteData },
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const response = await invitationService.sendInvite(
        "client-123",
        inviteData as any
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/invites/client-123",
        inviteData,
        expect.any(Object)
      );
      expect(response.success).toBe(true);
    });
  });

  describe("updateInvitation", () => {
    it("should update an invitation", async () => {
      const inviteData = {
        inviteeEmail: "updated@example.com",
        personalInfo: { firstName: "Jane", lastName: "Doe" },
      };

      const mockResponse = {
        data: {
          success: true,
          message: "Invitation updated",
          data: { iuid: "invite-123", ...inviteData },
        },
      };

      mockedAxios.patch.mockResolvedValue(mockResponse);

      const response = await invitationService.updateInvitation(
        "client-123",
        "invite-123",
        inviteData as any
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/invites/client-123/invite-123",
        inviteData,
        expect.any(Object)
      );
      expect(response.success).toBe(true);
    });
  });

  describe("acceptInvitation", () => {
    it("should accept an invitation", async () => {
      const acceptData = {
        token: "valid-token",
        email: "user@example.com",
        password: "password123",
        confirmPassword: "password123",
        firstName: "John",
        lastName: "Doe",
        lang: "en",
        timeZone: "UTC",
        termsAccepted: true,
        newsletterOptIn: false,
      };

      const mockResponse = {
        data: {
          success: true,
          message: "Invitation accepted",
          data: {
            user: { uid: "user-123", email: acceptData.email },
          },
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const response = await invitationService.acceptInvitation(
        "client-123",
        acceptData
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/invites/client-123/accept/valid-token",
        acceptData,
        expect.any(Object)
      );
      expect(response.success).toBe(true);
    });
  });

  describe("declineInvitation", () => {
    it("should decline an invitation", async () => {
      const declineData = {
        token: "valid-token",
        reason: "Not interested",
      };

      const mockResponse = {
        data: {
          success: true,
          message: "Invitation declined",
        },
      };

      mockedAxios.patch.mockResolvedValue(mockResponse);

      const response = await invitationService.declineInvitation(
        "client-123",
        declineData
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/invites/client-123/decline/valid-token",
        declineData,
        expect.any(Object)
      );
      expect(response.success).toBe(true);
    });
  });

  describe("validateInvitationToken", () => {
    it("should validate invitation token", async () => {
      const mockResponse = {
        data: {
          success: true,
          data: {
            email: "user@example.com",
            role: "staff",
            isValid: true,
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const response = await invitationService.validateInvitationToken(
        "client-123",
        "valid-token"
      );

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/invites/client-123/validate_token?token=valid-token",
        expect.any(Object)
      );
      expect(response.success).toBe(true);
    });
  });

  describe("CSV import", () => {
    const file = new File(["inviteeEmail\n"], "users.csv", {
      type: "text/csv",
    });
    // The axios wrapper resolves to the response body, not an AxiosResponse
    const jobStarted = {
      success: true,
      data: { processId: "42" },
      message: "CSV validation started",
    };

    it("returns the whole body so the wizard can read data.processId", async () => {
      mockedAxios.post.mockResolvedValue(jobStarted);

      const result = await invitationService.validateInvitationCsv(
        "client-123",
        file
      );

      expect(result).toEqual(jobStarted);
      expect(result.data?.processId).toBe("42");
    });

    it("sends the file and the column mapping as form fields", async () => {
      mockedAxios.post.mockResolvedValue(jobStarted);

      await invitationService.importInvitationsFromCsv("client-123", file, {
        "Work Email": "inviteeEmail",
      });

      const [url, formData] = mockedAxios.post.mock.calls[0] as [
        string,
        FormData,
      ];
      expect(url).toBe("/api/v1/invites/client-123/csv/import");
      expect(formData.get("csv_file")).toBe(file);
      expect(formData.get("columnMapping")).toBe(
        JSON.stringify({ "Work Email": "inviteeEmail" })
      );
    });

    it("omits the column mapping when there is none", async () => {
      mockedAxios.post.mockResolvedValue(jobStarted);

      await invitationService.validateInvitationCsv("client-123", file);

      const [, formData] = mockedAxios.post.mock.calls[0] as [string, FormData];
      expect(formData.has("columnMapping")).toBe(false);
    });

    it("fetches the importable fields", async () => {
      const fields = { fields: [{ key: "inviteeEmail" }], presetMapping: null };
      mockedAxios.get.mockResolvedValue({ success: true, data: fields });

      const result = await invitationService.getCsvImportFields("client-123");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/invites/client-123/csv/import-fields"
      );
      expect(result).toEqual(fields);
    });
  });
});
