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

const staffInvite = (reportsTo: string) => ({
  personalInfo: { firstName: "Sam", lastName: "Staff", phoneNumber: "" },
  inviteeEmail: "sam@example.com",
  role: "staff",
  status: "pending",
  employeeInfo: { jobTitle: "Agent", department: "operations", reportsTo },
});

describe("invitationSchema — employeeInfo.reportsTo", () => {
  it("accepts the supervisor's uid and sends it unchanged", () => {
    const sanitized = sanitizeInvitationFormData(staffInvite("SUPMGR000001"));
    const result = invitationSchema.safeParse(sanitized);

    expect(result.success).toBe(true);
    expect(result.success && result.data.employeeInfo?.reportsTo).toBe(
      "SUPMGR000001"
    );
  });

  it("drops a blank supervisor instead of sending an empty string", () => {
    const sanitized = sanitizeInvitationFormData(staffInvite(""));

    expect(invitationSchema.safeParse(sanitized).success).toBe(true);
    expect(sanitized.employeeInfo.reportsTo).toBeUndefined();
  });

  it("rejects a Mongo ObjectId or a typed name", () => {
    expect(
      invitationSchema.safeParse(staffInvite("6650f0c2a1b2c3d4e5f60718"))
        .success
    ).toBe(false);
    expect(invitationSchema.safeParse(staffInvite("Bob Manager")).success).toBe(
      false
    );
  });
});
