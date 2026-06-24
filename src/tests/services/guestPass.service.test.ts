import { guestPassService } from "@services/guestPass";
import { GuestPassStatus } from "@interfaces/guestPass.interface";

describe("GuestPass Service", () => {
  describe("getMyPasses", () => {
    it("should return passes for the current tenant", async () => {
      const result = await guestPassService.getMyPasses("client-abc");

      expect(result.success).toBe(true);
      expect(Array.isArray(result.data.items)).toBe(true);
      expect(result.data.pagination).toBeDefined();
      expect(result.data.pagination?.page).toBe(1);
    });

    it("should filter passes by status", async () => {
      const result = await guestPassService.getMyPasses("client-abc", {
        status: GuestPassStatus.ACTIVE,
      });

      expect(result.success).toBe(true);
      result.data.items.forEach((pass) => {
        expect(pass.status).toBe(GuestPassStatus.ACTIVE);
      });
    });
  });

  describe("getAllPasses", () => {
    it("should return all passes", async () => {
      const result = await guestPassService.getAllPasses("client-abc");

      expect(result.success).toBe(true);
      expect(result.data.items.length).toBeGreaterThan(0);
    });

    it("should filter by status", async () => {
      const result = await guestPassService.getAllPasses("client-abc", {
        status: GuestPassStatus.EXPIRED,
      });

      expect(result.success).toBe(true);
      result.data.items.forEach((pass) => {
        expect(pass.status).toBe(GuestPassStatus.EXPIRED);
      });
    });

    it("should filter by propertyId", async () => {
      const result = await guestPassService.getAllPasses("client-abc", {
        propertyId: "prop2",
      });

      expect(result.success).toBe(true);
      result.data.items.forEach((pass) => {
        expect(pass.propertyId).toBe("prop2");
      });
    });

    it("should filter by both status and propertyId", async () => {
      const result = await guestPassService.getAllPasses("client-abc", {
        status: GuestPassStatus.ACTIVE,
        propertyId: "prop1",
      });

      expect(result.success).toBe(true);
      result.data.items.forEach((pass) => {
        expect(pass.status).toBe(GuestPassStatus.ACTIVE);
        expect(pass.propertyId).toBe("prop1");
      });
    });
  });

  describe("getExpectedVisitors", () => {
    it("should return active and pending passes", async () => {
      const result = await guestPassService.getExpectedVisitors("client-abc");

      expect(result.success).toBe(true);
      result.data.items.forEach((pass) => {
        expect([GuestPassStatus.ACTIVE, GuestPassStatus.PENDING]).toContain(
          pass.status
        );
      });
    });
  });

  describe("getStats", () => {
    it("should return stats for tenant role", async () => {
      const result = await guestPassService.getStats("client-abc", "tenant");

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty("active");
      expect(result.data).toHaveProperty("pending");
      expect(result.data).toHaveProperty("used");
      expect(result.data).toHaveProperty("expired");
      expect(result.data).toHaveProperty("revoked");
      expect(result.data).toHaveProperty("unacknowledged");
      expect(result.data).toHaveProperty("total");
    });

    it("should return stats for admin role", async () => {
      const result = await guestPassService.getStats("client-abc", "admin");

      expect(result.success).toBe(true);
      expect(typeof result.data.total).toBe("number");
    });

    it("should return stats for security role", async () => {
      const result = await guestPassService.getStats("client-abc", "security");

      expect(result.success).toBe(true);
      expect(typeof result.data.unacknowledged).toBe("number");
    });
  });

  describe("getPassByGpuid", () => {
    it("should return a pass when gpuid exists", async () => {
      const result = await guestPassService.getPassByGpuid(
        "client-abc",
        "gp-001"
      );

      expect(result.success).toBe(true);
      expect(result.data).not.toBeNull();
      expect(result.data?.gpuid).toBe("gp-001");
      expect(result.data?.visitorName).toBe("John Doe");
    });

    it("should return null when gpuid does not exist", async () => {
      const result = await guestPassService.getPassByGpuid(
        "client-abc",
        "nonexistent"
      );

      expect(result.success).toBe(true);
      expect(result.data).toBeNull();
    });
  });

  describe("createPass", () => {
    it("should create a new pass with a 6-digit code", async () => {
      const result = await guestPassService.createPass("client-abc", {
        propertyId: "prop1",
        visitorName: "Test Visitor",
        hostName: "Test Host",
        sendViaSms: true,
        sendViaEmail: false,
        visitorPhone: "+1 555-000-0000",
        expiryMinutes: 30,
      });

      expect(result.success).toBe(true);
      expect(result.data.code).toMatch(/^\d{6}$/);
      expect(result.data.visitorName).toBe("Test Visitor");
      expect(result.data.hostName).toBe("Test Host");
      expect(result.data.status).toBe(GuestPassStatus.ACTIVE);
      expect(result.data.expiryMinutes).toBe(30);
    });

    it("should set delivery status based on delivery methods", async () => {
      const result = await guestPassService.createPass("client-abc", {
        propertyId: "prop1",
        visitorName: "Test",
        hostName: "Host",
        sendViaSms: true,
        sendViaEmail: true,
        visitorPhone: "+1 555-000-0000",
        visitorEmail: "test@email.com",
      });

      expect(result.data.sentVia).toContain("sms");
      expect(result.data.sentVia).toContain("email");
      expect(result.data.deliveryStatus.sms).toBe("sent");
      expect(result.data.deliveryStatus.email).toBe("sent");
    });

    it("should set correct validUntil based on expiryMinutes", async () => {
      const result = await guestPassService.createPass("client-abc", {
        propertyId: "prop1",
        visitorName: "Test",
        hostName: "Host",
        sendViaSms: true,
        sendViaEmail: false,
        visitorPhone: "+1 555-000-0000",
        expiryMinutes: 60,
      });

      const validFrom = new Date(result.data.validFrom).getTime();
      const validUntil = new Date(result.data.validUntil).getTime();
      const diffMinutes = (validUntil - validFrom) / 60_000;

      expect(diffMinutes).toBe(60);
    });
  });

  describe("validateCode", () => {
    it("should return valid result for an active pass code", async () => {
      const result = await guestPassService.validateCode("client-abc", {
        code: "483921",
        propertyId: "prop1",
      });

      expect(result.success).toBe(true);
      expect(result.data.valid).toBe(true);
      expect(result.data.pass).toBeDefined();
      expect(result.data.pass?.code).toBe("483921");
    });

    it("should return invalid result for a nonexistent code", async () => {
      const result = await guestPassService.validateCode("client-abc", {
        code: "000000",
        propertyId: "prop1",
      });

      expect(result.success).toBe(true);
      expect(result.data.valid).toBe(false);
      expect(result.data.reason).toBeDefined();
    });
  });

  describe("revokePass", () => {
    it("should revoke an existing pass", async () => {
      const result = await guestPassService.revokePass(
        "client-abc",
        "gp-001",
        "No longer needed"
      );

      expect(result.success).toBe(true);
      expect(result.data.status).toBe(GuestPassStatus.REVOKED);
    });

    it("should throw when pass does not exist", async () => {
      await expect(
        guestPassService.revokePass("client-abc", "nonexistent")
      ).rejects.toThrow("Pass not found");
    });
  });

  describe("acknowledgePass", () => {
    it("should acknowledge an existing pass", async () => {
      const result = await guestPassService.acknowledgePass(
        "client-abc",
        "gp-001"
      );

      expect(result.success).toBe(true);
      expect(result.data.isAcknowledged).toBe(true);
      expect(result.data.acknowledgedAt).toBeDefined();
    });

    it("should throw when pass does not exist", async () => {
      await expect(
        guestPassService.acknowledgePass("client-abc", "nonexistent")
      ).rejects.toThrow("Pass not found");
    });
  });

  describe("bulkAcknowledge", () => {
    it("should acknowledge multiple passes", async () => {
      const result = await guestPassService.bulkAcknowledge("client-abc", [
        "gp-001",
        "gp-002",
      ]);

      expect(result.success).toBe(true);
      expect(result.data.acknowledged).toBe(2);
    });
  });
});
