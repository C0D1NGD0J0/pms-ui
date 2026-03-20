import { invitationSchema } from "@validations/invitation.validations";

const baseValid = {
  personalInfo: { firstName: "John", lastName: "Doe" },
  inviteeEmail: "tenant@example.com",
  role: "tenant" as const,
  status: "pending" as const,
};

describe("invitationSchema — tenant invitation", () => {
  describe("tenant invite with no property", () => {
    it("succeeds without propertyId (property not required on invite)", async () => {
      const result = await invitationSchema.safeParseAsync(baseValid);
      expect(result.success).toBe(true);
    });

    it("succeeds as draft without propertyId", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        status: "draft",
      });
      expect(result.success).toBe(true);
    });

    it("succeeds with optional propertyId provided", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        tenantInfo: { propertyId: "prop-id-12345678" },
      });
      expect(result.success).toBe(true);
    });

    it("succeeds with optional propertyId and unitId provided", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        tenantInfo: {
          propertyId: "prop-id-12345678",
          unitId: "unit-id-12345678",
        },
      });
      expect(result.success).toBe(true);
    });
  });

  describe("non-tenant roles", () => {
    it("does not require property for staff invitations", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        role: "staff",
      });
      expect(result.success).toBe(true);
    });

    it("does not require property for vendor invitations", async () => {
      const result = await invitationSchema.safeParseAsync({
        ...baseValid,
        role: "vendor",
      });
      expect(result.success).toBe(true);
    });
  });
});
