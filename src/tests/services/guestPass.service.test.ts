import axios from "@configs/axios";
import { guestPassService } from "@services/guestPass";

jest.mock("@configs/axios");

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("GuestPass Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getMyPasses", () => {
    it("should fetch passes with multiple filters", async () => {
      const mockResponse = { success: true, data: { passes: [] } };
      mockedAxios.get.mockResolvedValue(mockResponse);

      await guestPassService.getMyPasses("client-abc", {
        status: "active" as any,
        propertyId: "prop-1",
        page: 2,
        limit: 10,
      });

      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining("status=active")
      );
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining("propertyId=prop-1")
      );
    });
  });

  describe("createPass", () => {
    it("should create a guest pass", async () => {
      const mockResponse = {
        success: true,
        data: { vpuid: "vp-new", code: "123456", visitorName: "John" },
        message: "Access code generated",
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const payload = {
        propertyId: "prop-1",
        visitorName: "John",
        hostName: "Jane",
        sendViaSms: true,
        sendViaEmail: false,
        visitorPhone: "+1555000000",
      };

      const result = await guestPassService.createPass(
        "client-abc",
        payload as any
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc",
        payload,
        { formId: "create-guest-pass" }
      );
      expect(result).toEqual(mockResponse);
    });

    it("should handle creation error", async () => {
      const mockError = {
        response: { data: { success: false, message: "Property not found" } },
      };
      mockedAxios.post.mockRejectedValue(mockError);

      await expect(
        guestPassService.createPass("client-abc", {
          propertyId: "invalid",
          visitorName: "John",
          hostName: "Jane",
          sendViaSms: true,
          sendViaEmail: false,
        } as any)
      ).rejects.toEqual(mockError);
    });
  });

  describe("revokePass", () => {
    it("should revoke a pass", async () => {
      const mockResponse = {
        success: true,
        data: { vpuid: "vp-001", status: "revoked" },
        message: "Pass revoked",
      };
      mockedAxios.delete.mockResolvedValue(mockResponse);

      const result = await guestPassService.revokePass(
        "client-abc",
        "vp-001",
        "No longer needed"
      );

      expect(mockedAxios.delete).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/vp-001",
        undefined,
        {
          data: { reason: "No longer needed" },
          formId: "revoke-guest-pass-vp-001",
        }
      );
      expect(result).toEqual(mockResponse);
    });

    it("should send no body when the reason is omitted", async () => {
      mockedAxios.delete.mockResolvedValue({ success: true });

      await guestPassService.revokePass("client-abc", "vp-001");
      await guestPassService.revokePass("client-abc", "vp-001", "");

      for (const call of mockedAxios.delete.mock.calls) {
        expect(call).toEqual([
          "/api/v1/guest-passes/client-abc/vp-001",
          undefined,
          { data: undefined, formId: "revoke-guest-pass-vp-001" },
        ]);
      }
    });
  });
});
