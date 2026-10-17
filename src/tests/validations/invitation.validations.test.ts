import {
  sanitizeInvitationFormData,
  invitationSchema,
} from "@validations/invitation.validations";

const vendorInvite = (vendorInfo: Record<string, unknown>) => ({
  personalInfo: { firstName: "Vera", lastName: "Vendor", phoneNumber: "" },
  inviteeEmail: "vera@example.com",
  role: "vendor",
  status: "pending",
  vendorInfo: {
    companyName: "Fix It Co",
    contactPerson: { name: "Vera Vendor", email: "vera@example.com" },
    ...vendorInfo,
  },
});

describe("invitationSchema — vendor service areas", () => {
  it("keeps vendorInfo.serviceAreas (the API/Vendor model field name)", () => {
    const sanitized = sanitizeInvitationFormData(
      vendorInvite({ serviceAreas: { maxDistance: 25 } })
    );
    const result = invitationSchema.safeParse(sanitized);

    expect(result.success).toBe(true);
    expect(result.success && result.data.vendorInfo?.serviceAreas).toEqual({
      maxDistance: 25,
    });
  });

  it("rejects a distance the Vendor model does not allow", () => {
    const result = invitationSchema.safeParse(
      vendorInvite({ serviceAreas: { maxDistance: 30 } })
    );

    expect(result.success).toBe(false);
  });
});
