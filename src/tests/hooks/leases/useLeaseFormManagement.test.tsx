import React from "react";
import { userService } from "@services/users";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useLeaseFormManagement } from "@app/(protectedRoutes)/leases/[cuid]/hooks/useLeaseFormManagement";
import {
  defaultLeaseFormValues,
  SigningMethodEnum,
  UtilityEnum,
} from "@interfaces/lease.interface";

// Mock dependencies
jest.mock("@app/(protectedRoutes)/leases/[cuid]/hooks/useLeasePreview", () => ({
  useGetLeasePreview: jest.fn(() => ({
    previewHtml: "",
    isLoadingPreview: false,
    fetchPreview: jest.fn(),
  })),
}));

jest.mock(
  "@app/(protectedRoutes)/leases/[cuid]/hooks/useGetLeaseByLuid",
  () => ({
    useGetLeaseByLuid: jest.fn(() => ({
      data: null,
      isLoading: false,
      isError: false,
    })),
  })
);

jest.mock(
  "@app/(protectedRoutes)/leases/[cuid]/hooks/useAvailableTenants",
  () => ({
    useAvailableTenants: jest.fn(() => ({
      data: [],
      isLoading: false,
    })),
  })
);

jest.mock(
  "@app/(protectedRoutes)/leases/[cuid]/hooks/useLeaseDuplication",
  () => ({
    useLeaseDuplication: jest.fn(() => ({
      isDuplicating: false,
      duplicateSource: null,
      duplicateData: null,
      error: null,
    })),
  })
);

jest.mock(
  "@app/(protectedRoutes)/leases/[cuid]/hooks/useLeaseableProperties",
  () => ({
    useLeaseableProperties: jest.fn(() => ({
      data: {
        properties: [
          {
            pid: "prop-1",
            name: "Property 1",
            address: "123 Main St",
            propertyType: "apartment",
            units: [
              { puid: "unit-1", unitNumber: "101" },
              { puid: "unit-2", unitNumber: "102" },
            ],
            financialInfo: {
              rentAmount: 200000,
              securityDeposit: 200000,
              currency: "USD",
            },
          },
          {
            pid: "prop-2",
            name: "Property 2",
            address: "456 Oak Ave",
            propertyType: "commercial",
            // e.g. imported by CSV and not yet verified
            leasingBlockedReason: "ownership_unverified",
            units: [],
          },
        ],
        metadata: {
          filteredProperties: [],
          filteredCount: 0,
        },
      },
      isLoading: false,
    })),
  })
);

let mockFeatures = ["leaseTemplates", "eSignature"];

jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: jest.fn(() => ({
    hasFeature: jest.fn((feature: string) => mockFeatures.includes(feature)),
    canCreate: jest.fn(() => true),
    isLimitReached: jest.fn(() => false),
    reportGenerationUsage: null,
    showUpgradeModal: jest.fn(),
    entitlements: {},
    limits: { properties: 10, units: 100, seats: 10 },
    usage: { properties: 0, units: 0, seats: 0 },
    status: "active",
    isLoading: false,
    verification: null,
    isAccountLocked: false,
    getUsageInfo: jest.fn(() => ({
      current: 0,
      limit: 10,
      remaining: 10,
      percentage: 0,
      isNearLimit: false,
    })),
  })),
}));

jest.mock("@src/hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: jest.fn(() => ({
    isAdmin: false,
    isManagerOrAbove: true,
    isStaffOrAbove: true,
    can: jest.fn(() => false),
    canAll: jest.fn(() => false),
    canAny: jest.fn(() => false),
  })),
}));

// Mock lease components used in accordionItems
jest.mock("@app/(protectedRoutes)/leases/[cuid]/components", () => ({
  PropertySelectionTab: () => null,
  FinancialDetailsTab: () => null,
  AdditionalTermsTab: () => null,
  RenewalOptionsTab: () => null,
  LeaseTermsTab: () => null,
  TenantInfoTab: () => null,
  LeaseNotesTab: () => null,
  SignatureTab: () => null,
  CoTenantsTab: () => null,
  DocumentsTab: () => null,
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const QueryWrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  QueryWrapper.displayName = "QueryWrapper";
  return QueryWrapper;
};

describe("useLeaseFormManagement", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFeatures = ["leaseTemplates", "eSignature"];
  });

  it("should initialize with default values for create mode", () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    expect(result.current.leaseForm.values).toBeDefined();
    expect(result.current.isFormValid).toBeDefined();
    // 9 items: property, tenant, lease-terms, financial, signature,
    // additional, cotenants, documents, notes (renewalOptions excluded when isAdmin=false)
    expect(result.current.accordionItems).toHaveLength(9);
  });

  it("should handle property selection and populate form fields", async () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    act(() => {
      result.current.handleOnChange("prop-1", "property.pid");
    });

    await waitFor(() => {
      expect(result.current.leaseForm.values.property.pid).toBe("prop-1");
      expect(result.current.leaseForm.values.property.address).toBe(
        "123 Main St"
      );
      expect(result.current.leaseForm.values.property.hasUnits).toBe(true);
      // financialInfo.rentAmount (200000 cents) is divided by 100 → 2000 dollars
      expect(result.current.leaseForm.values.fees.rentAmount).toBe(2000);
    });
  });

  it("switches back to monthly rent when the property's market doesn't pay yearly", async () => {
    const { result } = renderHook(
      () => useLeaseFormManagement({ cuid: "client-123", mode: "create" }),
      { wrapper: createWrapper() }
    );

    act(() => {
      result.current.leaseForm.setFieldValue("fees.paymentFrequency", "annual");
    });
    // The mocked property has no annualRentAllowed — e.g. one in Canada
    act(() => {
      result.current.handleOnChange("prop-1", "property.pid");
    });

    await waitFor(() =>
      expect(result.current.leaseForm.values.fees.paymentFrequency).toBe(
        "monthly"
      )
    );
  });

  it("should reset the unit puid when property changes", async () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    act(() => {
      result.current.handleOnChange("prop-1", "property.pid");
    });

    await waitFor(() => {
      expect(result.current.leaseForm.values.property.pid).toBe("prop-1");
    });

    act(() => {
      result.current.handleOnChange("unit-1", "property.puid");
    });

    await waitFor(() => {
      expect(result.current.leaseForm.values.property.puid).toBe("unit-1");
    });

    act(() => {
      result.current.handleOnChange("prop-2", "property.pid");
    });

    await waitFor(() => {
      expect(result.current.leaseForm.values.property.pid).toBe("prop-2");
      expect(result.current.leaseForm.values.property.puid).toBe("");
    });
  });

  it("should set hasUnits flag correctly", async () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    act(() => {
      result.current.handleOnChange("prop-1", "property.pid");
    });

    await waitFor(() => {
      expect(result.current.leaseForm.values.property.hasUnits).toBe(true);
    });

    act(() => {
      result.current.handleOnChange("prop-2", "property.pid");
    });

    await waitFor(() => {
      expect(result.current.leaseForm.values.property.hasUnits).toBe(false);
    });
  });

  it("should handle tenant selection type change", () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    act(() => {
      result.current.handleTenantSelectionTypeChange("invite");
    });

    expect(result.current.tenantSelectionType).toBe("invite");
    expect(result.current.leaseForm.values.tenantInfo.email).toBe("");
    expect(result.current.leaseForm.values.tenantInfo.firstName).toBe("");
    expect(result.current.leaseForm.values.tenantInfo.lastName).toBe("");
    expect(result.current.leaseForm.values.tenantInfo.uid).toBeUndefined();
  });

  it("should add and remove co-tenants", () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    act(() => {
      result.current.addCoTenant();
    });

    expect(result.current.leaseForm.values.coTenants).toHaveLength(1);

    act(() => {
      result.current.addCoTenant();
    });

    expect(result.current.leaseForm.values.coTenants).toHaveLength(2);

    act(() => {
      result.current.removeCoTenant(0);
    });

    expect(result.current.leaseForm.values.coTenants).toHaveLength(1);
  });

  it("should handle co-tenant field changes", () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    act(() => {
      result.current.addCoTenant();
    });

    act(() => {
      result.current.handleCoTenantChange(0, "name", "John Doe");
    });

    expect(result.current.leaseForm.values.coTenants?.[0].name).toBe(
      "John Doe"
    );

    act(() => {
      result.current.handleCoTenantChange(0, "email", "john@example.com");
    });

    expect(result.current.leaseForm.values.coTenants?.[0].email).toBe(
      "john@example.com"
    );
  });

  it("should handle utility toggles", () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    act(() => {
      result.current.handleUtilityToggle(UtilityEnum.WATER, true);
    });

    expect(result.current.leaseForm.values.utilitiesIncluded).toContain(
      UtilityEnum.WATER
    );

    act(() => {
      result.current.handleUtilityToggle(UtilityEnum.ELECTRICITY, true);
    });

    expect(result.current.leaseForm.values.utilitiesIncluded).toContain(
      UtilityEnum.ELECTRICITY
    );

    act(() => {
      result.current.handleUtilityToggle(UtilityEnum.WATER, false);
    });

    expect(result.current.leaseForm.values.utilitiesIncluded).not.toContain(
      UtilityEnum.WATER
    );
    expect(result.current.leaseForm.values.utilitiesIncluded).toContain(
      UtilityEnum.ELECTRICITY
    );
  });

  it("should detect tab errors correctly", () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    const hasPropertyErrors = result.current.hasTabErrors("property");
    expect(typeof hasPropertyErrors).toBe("boolean");
  });

  it("should check tab completion status", () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    expect(result.current.isTabCompleted("property")).toBe(false);
    expect(result.current.isTabCompleted("tenant")).toBe(false);
    expect(result.current.isTabCompleted("leaseTerms")).toBe(false);
    expect(result.current.isTabCompleted("financial")).toBe(false);
  });

  it("withholds the Lease Terms checkmark when a rule fails, and names it in incompleteSections", () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      { wrapper: createWrapper() }
    );

    // A complete lease, except the term is shorter than 90 days. The cross-field
    // rules only run once every basic field passes, so the rest must be valid.
    const ymd = (daysFromNow: number) => {
      const d = new Date();
      d.setDate(d.getDate() + daysFromNow);
      return d.toISOString().slice(0, 10);
    };
    const fields: Record<string, unknown> = {
      "property.pid": "prop-1",
      "tenantInfo.uid": "tenant-1",
      type: "fixed_term",
      templateType: "generic",
      "duration.startDate": ymd(7),
      "duration.endDate": ymd(37),
      "fees.rentAmount": 1500,
      "fees.securityDeposit": 500,
      "fees.acceptedPaymentMethod": "auto-debit",
      signingMethod: "manual",
    };
    Object.entries(fields).forEach(([field, value]) =>
      act(() => {
        result.current.leaseForm.setFieldValue(field as any, value as any);
      })
    );

    expect(result.current.isTabCompleted("leaseTerms")).toBe(false);
    expect(result.current.isFormValid).toBe(false);
    expect(result.current.incompleteSections).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sectionId: "lease-terms",
          label: "Lease Terms",
          message: expect.stringContaining("at least 90 days"),
        }),
      ])
    );
  });

  it("keeps the missing-items list empty until every section looks filled in", () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      { wrapper: createWrapper() }
    );

    // Blank form: invalid, but the unchecked sections already show what's left
    expect(result.current.isFormValid).toBe(false);
    expect(result.current.incompleteSections).toEqual([]);
  });

  it("should generate correct property and unit options", () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    expect(result.current.propertyOptions).toHaveLength(2);
    expect(result.current.propertyOptions[0].value).toBe("prop-1");
    expect(result.current.propertyOptions[0].label).toContain("Property 1");
    expect(result.current.propertyOptions[0].label).toContain("123 Main St");
    // Properties failing the ownership checks are listed but not selectable
    expect(result.current.propertyOptions[0].disabled).toBe(false);
    expect(result.current.propertyOptions[1].disabled).toBe(true);
  });

  it("labels assignable managers by real name, not their public display name", async () => {
    const spy = jest
      .spyOn(userService, "getClientPropertyManagers")
      .mockResolvedValue({
        items: [
          {
            uid: "u1",
            fullName: "Sam Douglas",
            displayName: "Nacho Reality Inc.",
            email: "sam@example.com",
          },
          {
            uid: "u2",
            fullName: "",
            displayName: "",
            email: "ops@example.com",
          },
        ],
      } as any);

    const { result } = renderHook(
      () => useLeaseFormManagement({ cuid: "client-123", mode: "create" }),
      { wrapper: createWrapper() }
    );

    // managerOptions is passed straight into the Property & Unit tab element
    const managerOptions = () =>
      (
        result.current.accordionItems.find((item) => item.id === "property")
          ?.content as React.ReactElement<{ managerOptions: unknown[] }>
      ).props.managerOptions as { value: string; label: string }[];

    await waitFor(() => expect(managerOptions()).toHaveLength(3));
    expect(managerOptions()[1]).toEqual({ value: "u1", label: "Sam Douglas" });
    // Falls back to email when no name was entered
    expect(managerOptions()[2].label).toBe("ops@example.com");
    spy.mockRestore();
  });

  describe("plans without e-signature", () => {
    beforeEach(() => {
      mockFeatures = ["leaseTemplates"];
    });

    const accordionIds = (items: { id: string }[]) => items.map((i) => i.id);

    it("hides the Signature Settings tab", () => {
      const { result } = renderHook(
        () => useLeaseFormManagement({ cuid: "client-123", mode: "create" }),
        { wrapper: createWrapper() }
      );

      expect(accordionIds(result.current.accordionItems)).not.toContain(
        "signature"
      );
      expect(result.current.accordionItems).toHaveLength(8);
    });

    it("auto-fills renewal generation but not signature auto-send", async () => {
      const { result } = renderHook(
        () => useLeaseFormManagement({ cuid: "client-123", mode: "create" }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.leaseForm.setFieldValue("duration", {
          ...result.current.leaseForm.values.duration,
          startDate: "2026-01-01",
          endDate: "2027-01-01",
        });
      });

      await waitFor(() =>
        expect(
          result.current.leaseForm.values.renewalOptions
            ?.daysBeforeExpiryToGenerateRenewal
        ).toBe(45)
      );
      expect(
        result.current.leaseForm.values.renewalOptions
          ?.daysBeforeExpiryToAutoSendSignature
      ).toBe(0);
    });

    it("defaults new leases to manual signing", async () => {
      const { result } = renderHook(
        () => useLeaseFormManagement({ cuid: "client-123", mode: "create" }),
        { wrapper: createWrapper() }
      );

      await waitFor(() =>
        expect(result.current.leaseForm.values.signingMethod).toBe(
          SigningMethodEnum.MANUAL
        )
      );
    });

    it("pins manual signing even when the form starts as electronic", async () => {
      const { result } = renderHook(
        () =>
          useLeaseFormManagement({
            cuid: "client-123",
            mode: "create",
            initialValues: {
              ...defaultLeaseFormValues,
              signingMethod: SigningMethodEnum.ELECTRONIC,
            },
          }),
        { wrapper: createWrapper() }
      );

      await waitFor(() =>
        expect(result.current.leaseForm.values.signingMethod).toBe(
          SigningMethodEnum.MANUAL
        )
      );
    });
  });

  it("shows the Signature Settings tab and leaves the method unset with e-signature", () => {
    const { result } = renderHook(
      () => useLeaseFormManagement({ cuid: "client-123", mode: "create" }),
      { wrapper: createWrapper() }
    );

    expect(result.current.accordionItems.map((item) => item.id)).toContain(
      "signature"
    );
    expect(result.current.leaseForm.values.signingMethod).toBeUndefined();
  });

  it("should set templateType based on property type", async () => {
    const { result } = renderHook(
      () =>
        useLeaseFormManagement({
          cuid: "client-123",
          mode: "create",
        }),
      {
        wrapper: createWrapper(),
      }
    );

    act(() => {
      result.current.handleOnChange("prop-1", "property.pid");
    });

    await waitFor(() => {
      expect(result.current.leaseForm.values.templateType).toBe(
        "residential-apartment"
      );
    });

    act(() => {
      result.current.handleOnChange("prop-2", "property.pid");
    });

    await waitFor(() => {
      expect(result.current.leaseForm.values.templateType).toBe(
        "commercial-office"
      );
    });
  });

  describe("details changed for the user", () => {
    const renderCreate = () =>
      renderHook(
        () => useLeaseFormManagement({ cuid: "client-123", mode: "create" }),
        { wrapper: createWrapper() }
      );

    const reportAutoAdjust = (
      result: ReturnType<typeof renderCreate>["result"],
      changes: Record<string, string | null>
    ) => {
      const leaseTerms = result.current.accordionItems.find(
        (item) => item.id === "lease-terms"
      );
      act(() => {
        (leaseTerms?.content as React.ReactElement<any>).props.onAutoAdjust(
          changes
        );
      });
    };

    it("saves straight away when nothing was changed for the user", () => {
      const { result } = renderCreate();
      const proceed = jest.fn();

      act(() => result.current.confirmAutoAdjustments(proceed));

      expect(proceed).toHaveBeenCalled();
      expect(result.current.autoAdjustmentsConfirm.isOpen).toBe(false);
    });

    it("opens the confirmation popup and saves only once confirmed", () => {
      const { result } = renderCreate();
      reportAutoAdjust(result, {
        fixedTerm: "Lease type changed from month-to-month to fixed-term",
      });
      const proceed = jest.fn();

      act(() => result.current.confirmAutoAdjustments(proceed));

      expect(proceed).not.toHaveBeenCalled();
      expect(result.current.autoAdjustmentsConfirm).toMatchObject({
        isOpen: true,
        changes: ["Lease type changed from month-to-month to fixed-term"],
      });

      act(() => result.current.autoAdjustmentsConfirm.onConfirm());
      expect(proceed).toHaveBeenCalledTimes(1);
      expect(result.current.autoAdjustmentsConfirm.isOpen).toBe(false);

      // Confirmed once — the next save doesn't ask again
      act(() => result.current.confirmAutoAdjustments(proceed));
      expect(result.current.autoAdjustmentsConfirm.isOpen).toBe(false);
      expect(proceed).toHaveBeenCalledTimes(2);
    });

    it("doesn't ask about the annual rent once rent is monthly again", () => {
      const { result } = renderCreate();
      reportAutoAdjust(result, {
        annualRent: "Annual rent set to $12,000.00",
        fixedTerm: "Lease type changed from month-to-month to fixed-term",
      });
      reportAutoAdjust(result, { annualRent: null });

      act(() => result.current.confirmAutoAdjustments(jest.fn()));

      // The lease type change still applies, so it's still confirmed
      expect(result.current.autoAdjustmentsConfirm.changes).toEqual([
        "Lease type changed from month-to-month to fixed-term",
      ]);
    });

    it("saves without asking when the only change was withdrawn", () => {
      const { result } = renderCreate();
      reportAutoAdjust(result, { annualRent: "Annual rent set to $12,000.00" });
      reportAutoAdjust(result, { annualRent: null });
      const proceed = jest.fn();

      act(() => result.current.confirmAutoAdjustments(proceed));

      expect(proceed).toHaveBeenCalled();
      expect(result.current.autoAdjustmentsConfirm.isOpen).toBe(false);
    });

    it("goes back to the form without saving when the user wants to review", () => {
      const { result } = renderCreate();
      reportAutoAdjust(result, { annualRent: "Annual rent set to $12,000.00" });
      const proceed = jest.fn();

      act(() => result.current.confirmAutoAdjustments(proceed));
      act(() => result.current.autoAdjustmentsConfirm.onReview());

      expect(proceed).not.toHaveBeenCalled();
      expect(result.current.autoAdjustmentsConfirm.isOpen).toBe(false);
    });
  });
});
