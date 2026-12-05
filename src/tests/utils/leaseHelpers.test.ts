import {
  defaultLeaseFormValues,
  LeaseDocumentItem,
  SigningMethodEnum,
  LeaseStatusEnum,
  LeaseDetailData,
} from "@interfaces/lease.interface";
import {
  transformLeaseForDuplication,
  annualLeaseMinimumEndDate,
  transformPetPolicyForForm,
  buildLeaseRenewalPayload,
  canSendLeaseForSignature,
  canManuallyActivateLease,
  getVisibleLeaseDocuments,
  getProposedRenewalTerm,
  transformLeaseForEdit,
} from "@utils/leaseHelpers";

describe("transformLeaseForDuplication", () => {
  const mockLeaseData: LeaseDetailData = {
    id: "lease-1",
    luid: "lease-123",
    leaseNumber: "L-001",
    status: "active",
    property: {
      id: "prop-1",
      unitId: "unit-1",
      address: "123 Main St",
      name: "Property 1",
    },
    fees: {
      rentAmount: 250000,
      currency: "USD",
      rentDueDay: 1,
      securityDeposit: 250000,
      lateFeeAmount: 5000,
      lateFeeDays: 5,
      lateFeeType: "fixed",
      lateFeePercentage: 0,
      acceptedPaymentMethod: ["bank_transfer", "credit_card"],
    },
    type: "fixed_term",
    templateType: "standard",
    signingMethod: "electronic",
    utilitiesIncluded: ["water", "electricity"],
    petPolicy: {
      allowed: true,
      deposit: 50000,
      monthlyFee: 2500,
    },
    renewalOptions: {
      autoRenew: false,
      noticePeriodDays: 30,
    },
    tenantInfo: {
      id: "tenant-1",
      email: "john@example.com",
      firstName: "John",
      lastName: "Doe",
    },
    duration: {
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      moveInDate: "2024-01-05",
    },
    coTenants: [
      {
        id: "cotenant-1",
        email: "jane@example.com",
        firstName: "Jane",
        lastName: "Doe",
      },
    ],
    leaseDocument: [
      {
        id: "doc-1",
        name: "lease.pdf",
        url: "https://example.com/lease.pdf",
      },
    ],
    internalNotes: "Some internal notes about this lease",
  } as any;

  it("should copy financial terms from original lease", () => {
    const result = transformLeaseForDuplication(mockLeaseData);

    // transformLeaseForDuplication divides cent values by 100 for display
    expect(result.fees).toEqual({
      rentAmount: 2500,
      currency: "USD",
      rentDueDay: 1,
      securityDeposit: 2500,
      lateFeeAmount: 50,
      lateFeeDays: 5,
      lateFeeType: "fixed",
      lateFeePercentage: 0,
      acceptedPaymentMethod: ["bank_transfer", "credit_card"],
      processingFeePayer: "landlord",
      paymentFrequency: "monthly",
      annualRentAmount: undefined,
      paymentInstructions: "",
    });
  });

  it("keeps a yearly lease yearly, with its annual rent in dollars", () => {
    const result = transformLeaseForDuplication({
      ...mockLeaseData,
      fees: {
        ...mockLeaseData.fees,
        paymentFrequency: "annual",
        annualRentAmount: 3000000,
        paymentInstructions: "GTBank 0123456789",
      },
    } as any);

    expect(result.fees?.paymentFrequency).toBe("annual");
    expect(result.fees?.annualRentAmount).toBe(30000);
    expect(result.fees?.paymentInstructions).toBe("GTBank 0123456789");
  });

  it("should copy lease settings from original lease", () => {
    const result = transformLeaseForDuplication(mockLeaseData);

    expect(result.type).toBe("fixed_term");
    expect(result.templateType).toBe("standard");
    expect(result.signingMethod).toBe("electronic");
    expect(result.utilitiesIncluded).toEqual(["water", "electricity"]);
    // Pet fees are stored in cents and edited in dollars
    expect(result.petPolicy).toEqual({
      allowed: true,
      deposit: 500,
      monthlyFee: 25,
    });
    expect(result.renewalOptions).toEqual({
      autoRenew: false,
      noticePeriodDays: 30,
    });
  });

  it("should clear property information", () => {
    const result = transformLeaseForDuplication(mockLeaseData);

    expect(result.property).toEqual({
      pid: "",
      puid: "",
      address: "",
    });
  });

  it("should clear tenant information", () => {
    const result = transformLeaseForDuplication(mockLeaseData);

    expect(result.tenantInfo).toEqual({
      uid: "",
      email: "",
      firstName: "",
      lastName: "",
    });
  });

  it("should clear duration dates", () => {
    const result = transformLeaseForDuplication(mockLeaseData);

    expect(result.duration).toEqual({
      startDate: "",
      endDate: "",
      moveInDate: "",
    });
  });

  it("should clear co-tenants", () => {
    const result = transformLeaseForDuplication(mockLeaseData);

    expect(result.coTenants).toEqual([]);
  });

  it("should clear lease documents", () => {
    const result = transformLeaseForDuplication(mockLeaseData);

    expect(result.leaseDocument).toEqual([]);
  });

  it("should clear internal notes", () => {
    const result = transformLeaseForDuplication(mockLeaseData);

    expect(result.internalNotes).toBe("");
  });

  it("should handle lease with missing optional fields", () => {
    const minimalLeaseData = {
      ...mockLeaseData,
      templateType: undefined,
      utilitiesIncluded: undefined,
      petPolicy: undefined,
      renewalOptions: undefined,
    } as any;

    const result = transformLeaseForDuplication(minimalLeaseData);

    expect(result.templateType).toBe("");
    expect(result.utilitiesIncluded).toEqual([]);
    expect(result.petPolicy).toEqual(defaultLeaseFormValues.petPolicy);
    expect(result.renewalOptions).toEqual(
      defaultLeaseFormValues.renewalOptions
    );
  });

  it("should convert financial values from cents to dollars", () => {
    const result = transformLeaseForDuplication(mockLeaseData);

    // transformLeaseForDuplication divides cent values by 100 for the form
    expect(result.fees?.rentAmount).toBe(2500); // 250000 cents → $2,500.00
    expect(result.fees?.securityDeposit).toBe(2500); // 250000 cents → $2,500.00
    expect(result.fees?.lateFeeAmount).toBe(50); // 5000 cents → $50.00
  });
});

describe("transformPetPolicyForForm", () => {
  it("converts pet deposit and monthly fee from cents to dollars", () => {
    expect(
      transformPetPolicyForForm({
        allowed: true,
        maxPets: 2,
        types: ["dog"],
        deposit: 25000,
        monthlyFee: 4550,
      })
    ).toEqual({
      allowed: true,
      maxPets: 2,
      types: ["dog"],
      deposit: 250,
      monthlyFee: 45.5,
    });
  });

  it("leaves missing pet fees unset", () => {
    const result = transformPetPolicyForForm({ allowed: false });
    expect(result.deposit).toBeUndefined();
    expect(result.monthlyFee).toBeUndefined();
  });

  it("falls back to the default pet policy when absent", () => {
    expect(transformPetPolicyForForm(undefined)).toEqual(
      defaultLeaseFormValues.petPolicy
    );
  });
});

describe("transformLeaseForEdit pet policy", () => {
  it("converts pet fees from cents to dollars for the edit form", () => {
    const result = transformLeaseForEdit({
      property: { id: "p1", unitId: "", address: { fullAddress: "1 Main" } },
      fees: { rentAmount: 100000, securityDeposit: 0, currency: "USD" },
      duration: {},
      petPolicy: { allowed: true, deposit: 30000, monthlyFee: 2000 },
    } as any);

    expect(result.petPolicy?.deposit).toBe(300);
    expect(result.petPolicy?.monthlyFee).toBe(20);
  });
});

describe("transformLeaseForEdit bank-transfer fee payer", () => {
  const editLease = (fees: Record<string, unknown>) =>
    transformLeaseForEdit({
      property: { id: "p1", unitId: "", address: { fullAddress: "1 Main" } },
      fees: {
        rentAmount: 100000,
        securityDeposit: 0,
        currency: "USD",
        ...fees,
      },
      duration: {},
    } as any);

  it("defaults to the landlord for leases saved before the option existed", () => {
    expect(editLease({}).fees?.processingFeePayer).toBe("landlord");
  });

  it("keeps the tenant when the lease passes the fee on", () => {
    expect(
      editLease({ processingFeePayer: "tenant" }).fees?.processingFeePayer
    ).toBe("tenant");
  });
});

describe("transformLeaseForEdit public ids", () => {
  it("prefills the property, unit, manager and tenant from their public ids", () => {
    const result = transformLeaseForEdit({
      // ObjectId refs stay internal; the form only uses the public ids beside them
      property: {
        id: "507f1f77bcf86cd799439011",
        unitId: "507f1f77bcf86cd799439012",
        managedBy: "507f1f77bcf86cd799439013",
        pid: "PROPERTY0001",
        puid: "UNIT00000001",
        managedByUid: "MANAGER00001",
        address: { fullAddress: "1 Main" },
      },
      tenantUid: "TENANT000001",
      fees: { rentAmount: 100000, securityDeposit: 0, currency: "USD" },
      duration: {},
    } as any);

    expect(result.property).toMatchObject({
      pid: "PROPERTY0001",
      puid: "UNIT00000001",
      managedBy: "MANAGER00001",
    });
    expect(result.tenantInfo?.uid).toBe("TENANT000001");
  });

  it("leaves the tenant blank while the lease points at a pending invitation", () => {
    const result = transformLeaseForEdit({
      property: { pid: "PROPERTY0001", address: { fullAddress: "1 Main" } },
      tenantUid: null,
      fees: { rentAmount: 100000, securityDeposit: 0, currency: "USD" },
      duration: {},
    } as any);

    expect(result.tenantInfo).toEqual(defaultLeaseFormValues.tenantInfo);
    expect(result.property?.puid).toBe("");
  });
});

describe("buildLeaseRenewalPayload", () => {
  // Shape of GET /leases/:cuid/:luid/lease_renewal (the renewal form's initial values)
  const renewalFormData = {
    property: {
      pid: "PROPERTY0001",
      puid: "UNIT00000001",
      address: "1 Main St",
      managedBy: "MANAGER00001",
    },
    tenantInfo: { uid: "TENANT000001" },
    tenant: { fullname: "Ada Lovelace" },
    duration: {
      startDate: "2027-01-01",
      endDate: "2027-12-31",
      moveInDate: "2027-01-01",
    },
    fees: { rentAmount: 1600, currency: "USD", rentDueDay: 1 },
    type: "fixed_term",
    signingMethod: "electronic",
    status: "active",
    leaseNumber: "L-2026-001",
    renewalOptions: { autoRenew: false, renewalTermMonths: 12 },
    petPolicy: { allowed: false },
    utilitiesIncluded: ["water"],
    coTenants: [],
    legalTerms: "",
  } as any;

  it("sends the lease's public ids back with the renewal terms", () => {
    const payload = buildLeaseRenewalPayload(renewalFormData);

    expect(payload.property).toEqual({
      pid: "PROPERTY0001",
      puid: "UNIT00000001",
      managedBy: "MANAGER00001",
    });
    expect(payload.tenantInfo).toEqual({ uid: "TENANT000001" });
    expect(payload.duration).toEqual(renewalFormData.duration);
    expect(payload.fees).toEqual(renewalFormData.fees);
  });

  it("never sends ObjectId refs or read-only lease fields", () => {
    const payload = buildLeaseRenewalPayload({
      ...renewalFormData,
      property: { ...renewalFormData.property, id: "507f1f77bcf86cd799439011" },
    });

    expect(payload.property).not.toHaveProperty("id");
    expect(payload.property).not.toHaveProperty("unitId");
    for (const field of ["tenant", "type", "status", "leaseNumber"]) {
      expect(payload).not.toHaveProperty(field);
    }
  });

  it("omits a blank unit and manager", () => {
    const payload = buildLeaseRenewalPayload({
      ...renewalFormData,
      property: { pid: "PROPERTY0001", puid: "", managedBy: "", address: "" },
    });

    expect(payload.property).toEqual({
      pid: "PROPERTY0001",
      puid: undefined,
      managedBy: undefined,
    });
  });
});

describe("canSendLeaseForSignature", () => {
  const lease = (
    status: LeaseStatusEnum,
    approvalStatus = "approved",
    signingMethod = SigningMethodEnum.ELECTRONIC
  ) => ({ status, approvalStatus, signingMethod });

  it("allows a lease that is ready for signature (manager- and admin-created leases)", () => {
    expect(
      canSendLeaseForSignature(lease(LeaseStatusEnum.READY_FOR_SIGNATURE))
    ).toBe(true);
  });

  it("allows an approved draft, which the API moves to ready for signature", () => {
    expect(canSendLeaseForSignature(lease(LeaseStatusEnum.DRAFT))).toBe(true);
  });

  it("blocks a draft still awaiting approval", () => {
    expect(
      canSendLeaseForSignature(lease(LeaseStatusEnum.DRAFT, "pending"))
    ).toBe(false);
  });

  it("blocks leases set to manual signing, and leases already out for signature", () => {
    expect(
      canSendLeaseForSignature(
        lease(
          LeaseStatusEnum.READY_FOR_SIGNATURE,
          "approved",
          SigningMethodEnum.MANUAL
        )
      )
    ).toBe(false);
    expect(
      canSendLeaseForSignature(lease(LeaseStatusEnum.PENDING_SIGNATURE))
    ).toBe(false);
  });
});

describe("canManuallyActivateLease", () => {
  const { DRAFT, READY_FOR_SIGNATURE, PENDING_SIGNATURE, ACTIVE } =
    LeaseStatusEnum;
  const { ELECTRONIC, MANUAL, PENDING } = SigningMethodEnum;

  it.each([
    [READY_FOR_SIGNATURE, "approved", MANUAL, true],
    [READY_FOR_SIGNATURE, "approved", PENDING, true],
    [READY_FOR_SIGNATURE, "approved", ELECTRONIC, false],
    [DRAFT, "approved", MANUAL, true],
    [DRAFT, "approved", PENDING, true],
    [DRAFT, "approved", ELECTRONIC, false],
    [DRAFT, "pending", MANUAL, false],
    [DRAFT, "rejected", PENDING, false],
    [PENDING_SIGNATURE, "approved", MANUAL, false],
    [ACTIVE, "approved", MANUAL, false],
  ])(
    "status %s, approval %s, signing %s -> %s",
    (status, approvalStatus, signingMethod, expected) => {
      expect(
        canManuallyActivateLease({ status, approvalStatus, signingMethod })
      ).toBe(expected);
    }
  );
});

describe("getVisibleLeaseDocuments", () => {
  const doc = (
    documentType: string,
    status?: LeaseDocumentItem["status"]
  ): LeaseDocumentItem => ({
    documentType,
    status,
    url: `https://files.example.com/${documentType}`,
    key: `${documentType}-${status}`,
    filename: `${documentType}.pdf`,
    mimeType: "application/pdf",
    size: 2048,
    uploadedAt: "2026-01-01T00:00:00.000Z",
    uploadedBy: "user-1",
  });

  it("keeps only active versions and puts the signed lease first", () => {
    const visible = getVisibleLeaseDocuments([
      doc("lease_agreement", "active"),
      doc("signed_lease", "inactive"),
      doc("other", "failed"),
      doc("signed_lease", "active"),
      doc("other", "deleted"),
    ]);

    expect(visible.map((d) => [d.documentType, d.status])).toEqual([
      ["signed_lease", "active"],
      ["lease_agreement", "active"],
    ]);
  });

  it("treats documents without a status as active", () => {
    expect(getVisibleLeaseDocuments([doc("other")])).toHaveLength(1);
  });
});

describe("getProposedRenewalTerm", () => {
  it("starts the day after the current end date and runs the requested months", () => {
    expect(getProposedRenewalTerm("2026-12-31T00:00:00.000Z", 12)).toEqual({
      startDate: "2027-01-01",
      endDate: "2028-01-01",
    });
  });
});

describe("annualLeaseMinimumEndDate", () => {
  it("is the day before the first anniversary", () => {
    expect(annualLeaseMinimumEndDate("2026-11-01")).toBe("2027-10-31");
  });

  it("treats Feb 28 as the anniversary of a Feb 29 start", () => {
    expect(annualLeaseMinimumEndDate("2028-02-29")).toBe("2029-02-27");
  });
});
