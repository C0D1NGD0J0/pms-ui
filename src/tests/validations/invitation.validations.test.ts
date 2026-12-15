import {
  REPORTS_TO_REQUIRED_MESSAGE,
  sanitizeInvitationFormData,
  getAdminReportsToError,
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

const staffInvite = (reportsTo: string, role = "staff") => ({
  personalInfo: { firstName: "Sam", lastName: "Staff", phoneNumber: "" },
  inviteeEmail: "sam@example.com",
  role,
  status: "pending",
  employeeInfo: { jobTitle: "Agent", department: "operations", reportsTo },
});

const reportsToIssue = (data: Record<string, unknown>) => {
  const result = invitationSchema.safeParse(sanitizeInvitationFormData(data));
  return result.success
    ? undefined
    : result.error.issues.find(
        (issue) => issue.path.join(".") === "employeeInfo.reportsTo"
      );
};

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

    expect(sanitized.employeeInfo.reportsTo).toBeUndefined();
  });

  it.each(["staff", "manager"])(
    "requires a supervisor for a %s invitation",
    (role) => {
      expect(reportsToIssue(staffInvite("", role))?.message).toBe(
        "Select who this person reports to"
      );
    }
  );

  it("leaves the admin supervisor rule to getAdminReportsToError", () => {
    expect(reportsToIssue(staffInvite("", "admin"))).toBeUndefined();
  });
});

describe("getAdminReportsToError", () => {
  const adminInvite = (reportsTo?: string) => ({
    role: "admin",
    employeeInfo: { reportsTo },
  });

  it("requires a supervisor for an admin when the account has a super-admin", () => {
    expect(getAdminReportsToError(adminInvite(), true)).toBe(
      REPORTS_TO_REQUIRED_MESSAGE
    );
  });

  it("allows an admin without a supervisor when there is no super-admin", () => {
    expect(getAdminReportsToError(adminInvite(), false)).toBeUndefined();
  });

  it("passes once a supervisor is picked", () => {
    expect(
      getAdminReportsToError(adminInvite("SUPOWN000001"), true)
    ).toBeUndefined();
  });

  it("ignores other roles", () => {
    expect(
      getAdminReportsToError({ role: "staff", employeeInfo: {} }, true)
    ).toBeUndefined();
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

describe("invitationSchema — department", () => {
  const departmentIssue = (role: string, department: string) => {
    const result = invitationSchema.safeParse(
      sanitizeInvitationFormData({
        ...staffInvite("SUPMGR000001", role),
        employeeInfo: {
          jobTitle: "Lead",
          department,
          reportsTo: "SUPMGR000001",
        },
      })
    );
    return result.success
      ? undefined
      : result.error.issues.find(
          (issue) => issue.path.join(".") === "employeeInfo.department"
        );
  };

  it("requires a department for staff", () => {
    expect(departmentIssue("staff", "")?.message).toBe(
      "Department is required for staff"
    );
  });

  // Managers and admins have no department picker; requiring one blocked their invites
  it.each(["manager", "admin"])(
    "lets a %s invitation go without one",
    (role) => {
      expect(departmentIssue(role, "")).toBeUndefined();
    }
  );
});

const ownerInvite = (ownerInfo?: Record<string, unknown>) => ({
  personalInfo: { firstName: "Ada", lastName: "Okafor", phoneNumber: "" },
  inviteeEmail: "ada@example.com",
  role: "owner",
  status: "pending",
  ...(ownerInfo ? { ownerInfo } : {}),
});

describe("invitationSchema — unit owners", () => {
  it("keeps the unit the owner owns and the billing choice", () => {
    const sanitized = sanitizeInvitationFormData(
      ownerInvite({
        propertyId: "PROPERTY0001",
        unitId: "UNIT00000005",
        enableFacilityBilling: true,
      })
    );
    const result = invitationSchema.safeParse(sanitized);

    expect(result.success).toBe(true);
    expect(result.success && result.data.ownerInfo).toEqual({
      propertyId: "PROPERTY0001",
      unitId: "UNIT00000005",
      enableFacilityBilling: true,
    });
  });

  it("requires an owner invite to name the property and unit", () => {
    const result = invitationSchema.safeParse(
      ownerInvite({ propertyId: "", unitId: "" })
    );

    expect(result.success).toBe(false);
    const paths = result.success
      ? []
      : result.error.issues.map((issue) => issue.path.join("."));
    expect(paths).toEqual(
      expect.arrayContaining(["ownerInfo.propertyId", "ownerInfo.unitId"])
    );
  });

  it("drops ownerInfo from invites for other roles", () => {
    const sanitized = sanitizeInvitationFormData({
      ...vendorInvite({}),
      ownerInfo: { propertyId: "PROPERTY0001", unitId: "UNIT00000005" },
    });

    expect(sanitized.ownerInfo).toBeUndefined();
  });
});
