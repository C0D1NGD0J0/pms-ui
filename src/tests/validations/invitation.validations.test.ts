import { invitationSchema } from "@validations/invitation.validations";

const baseValid = {
  personalInfo: { firstName: "John", lastName: "Doe" },
  inviteeEmail: "tenant@example.com",
  role: "tenant" as const,
  status: "pending" as const,
};

describe("invitationSchema — tenant property/unit validation", () => {
  describe("propertyId requirement", () => {
    it("requires propertyId when sending a tenant invitation (status=pending)", async () => {
      const result = await invitationSchema.safeParseAsync(baseValid);
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join("."));
        expect(paths).toContain("tenantInfo.propertyId");
      }
    });

    it("requires propertyId when status is sent (not draft)", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        status: "sent",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join("."));
        expect(paths).toContain("tenantInfo.propertyId");
      }
    });

    it("does NOT require propertyId when saving as draft", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        status: "draft",
      });
      expect(result.success).toBe(true);
    });

    it("passes when propertyId is provided on a pending tenant invite", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        tenantInfo: { propertyId: "prop-id-12345678" },
      });
      expect(result.success).toBe(true);
    });
  });

  describe("unitId requirement when property has units", () => {
    it("requires unitId when propertyHasUnits=true and status is not draft", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        tenantInfo: { propertyId: "prop-id-12345678", propertyHasUnits: true },
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join("."));
        expect(paths).toContain("tenantInfo.unitId");
      }
    });

    it("does NOT require unitId when propertyHasUnits=false", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        tenantInfo: { propertyId: "prop-id-12345678", propertyHasUnits: false },
      });
      expect(result.success).toBe(true);
    });

    it("does NOT require unitId when propertyHasUnits is absent", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        tenantInfo: { propertyId: "prop-id-12345678" },
      });
      expect(result.success).toBe(true);
    });

    it("does NOT require unitId when draft even if propertyHasUnits=true", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        status: "draft",
        tenantInfo: { propertyHasUnits: true },
      });
      expect(result.success).toBe(true);
    });

    it("passes when both propertyId and unitId are provided and property has units", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        tenantInfo: {
          propertyId: "prop-id-12345678",
          unitId: "unit-id-12345678",
          propertyHasUnits: true,
        },
      });
      expect(result.success).toBe(true);
    });
  });

  describe("non-tenant roles", () => {
    it("does not apply property validation to staff invitations", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        role: "staff",
        status: "pending",
      });
      expect(result.success).toBe(true);
    });

    it("does not apply property validation to vendor invitations", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        role: "vendor",
        status: "pending",
      });
      expect(result.success).toBe(true);
    });
  });
});
