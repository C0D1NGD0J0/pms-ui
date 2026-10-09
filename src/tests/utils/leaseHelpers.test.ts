import {
  defaultLeaseFormValues,
  LeaseDetailData,
} from "@interfaces/lease.interface";
import {
  transformLeaseForDuplication,
  transformPetPolicyForForm,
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
    });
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
      id: "",
      unitId: "",
      address: "",
    });
  });

  it("should clear tenant information", () => {
    const result = transformLeaseForDuplication(mockLeaseData);

    expect(result.tenantInfo).toEqual({
      id: "",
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
