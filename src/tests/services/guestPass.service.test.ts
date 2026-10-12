import axios from "@configs/axios";
import { guestPassService } from "@services/guestPass";

jest.mock("@configs/axios");

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("GuestPass Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getMyPasses", () => {
    it("should fetch passes without filters", async () => {
      const mockResponse = {
        success: true,
        data: { passes: [{ vpuid: "vp-001", visitorName: "John" }] },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await guestPassService.getMyPasses("client-abc");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc"
      );
      expect(result).toEqual(mockResponse);
    });

    it("should fetch passes with status filter", async () => {
      const mockResponse = { success: true, data: { passes: [] } };
      mockedAxios.get.mockResolvedValue(mockResponse);

      await guestPassService.getMyPasses("client-abc", {
        status: "active" as any,
      });

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc?status=active"
      );
    });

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

  describe("getExpectedVisitors", () => {
    it("should fetch expected visitors", async () => {
      const mockResponse = {
        success: true,
        data: { passes: [{ vpuid: "vp-002" }] },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await guestPassService.getExpectedVisitors("client-abc");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/expected"
      );
      expect(result).toEqual(mockResponse);
    });

    it("should pass timeWindow filter", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { passes: [] },
      });

      await guestPassService.getExpectedVisitors("client-abc", {
        timeWindow: "next_hour",
      });

      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining("timeWindow=next_hour")
      );
    });
  });

  describe("getPass", () => {
    it("fetches a single pass by vpuid", async () => {
      const mockResponse = { success: true, data: { vpuid: "VP12345678AB" } };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await guestPassService.getPass(
        "client-abc",
        "VP12345678AB"
      );

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/VP12345678AB"
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("getStats", () => {
    it("should fetch stats", async () => {
      const mockResponse = {
        success: true,
        data: {
          active: 5,
          pending: 2,
          used: 3,
          expired: 1,
          revoked: 0,
          unacknowledged: 2,
          total: 11,
        },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await guestPassService.getStats("client-abc");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/stats",
        undefined
      );
      expect(result).toEqual(mockResponse);
    });

    it("should pass propertyId filter", async () => {
      mockedAxios.get.mockResolvedValue({ success: true, data: {} });

      await guestPassService.getStats("client-abc", "prop-1");

      // Sent as a params object so the wrapper URL-encodes it
      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/stats",
        { propertyId: "prop-1" }
      );
    });
  });

  describe("getCheckInProperties", () => {
    it("should fetch the properties the caller can check visitors in at", async () => {
      const mockResponse = {
        success: true,
        data: [{ pid: "PID123ABCDEF", name: "Maple Court" }],
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await guestPassService.getCheckInProperties("client-abc");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/properties"
      );
      expect(result).toEqual(mockResponse);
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

  describe("validateCode", () => {
    it("should validate a code", async () => {
      const mockResponse = {
        success: true,
        data: { valid: true, pass: { vpuid: "vp-001", visitorName: "John" } },
        message: "Code is valid",
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await guestPassService.validateCode("client-abc", {
        code: "483921",
        propertyId: "prop-1",
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/validate",
        { code: "483921", propertyId: "prop-1" },
        { formId: "validate-guest-pass" }
      );
      expect(result).toEqual(mockResponse);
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

    it("should handle revoke error", async () => {
      const mockError = {
        response: { data: { success: false, message: "Pass not found" } },
      };
      mockedAxios.delete.mockRejectedValue(mockError);

      await expect(
        guestPassService.revokePass("client-abc", "nonexistent")
      ).rejects.toEqual(mockError);
    });
  });

  describe("acknowledgePass", () => {
    it("should acknowledge a pass", async () => {
      const mockResponse = {
        success: true,
        data: { vpuid: "vp-001", isAcknowledged: true },
      };
      mockedAxios.patch.mockResolvedValue(mockResponse);

      const result = await guestPassService.acknowledgePass(
        "client-abc",
        "vp-001"
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/vp-001/acknowledge"
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("bulkAcknowledge", () => {
    it("should acknowledge multiple passes", async () => {
      const mockResponse = {
        success: true,
        data: { acknowledged: 3 },
        message: "3 passes acknowledged",
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await guestPassService.bulkAcknowledge("client-abc", [
        "vp-001",
        "vp-002",
        "vp-003",
      ]);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/bulk-acknowledge",
        { passIds: ["vp-001", "vp-002", "vp-003"] },
        { formId: "bulk-acknowledge" }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("getUnacknowledgedCount", () => {
    it("should fetch unacknowledged count", async () => {
      const mockResponse = { success: true, data: { count: 5 } };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result =
        await guestPassService.getUnacknowledgedCount("client-abc");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/unacknowledged-count",
        undefined
      );
      expect(result).toEqual(mockResponse);
    });

    it("should pass propertyId as an encoded query param", async () => {
      mockedAxios.get.mockResolvedValue({ success: true, data: { count: 0 } });

      await guestPassService.getUnacknowledgedCount("client-abc", "prop-1");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/guest-passes/client-abc/unacknowledged-count",
        { propertyId: "prop-1" }
      );
    });
  });
});
