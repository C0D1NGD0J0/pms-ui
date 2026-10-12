import React from "react";
import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { VendorAccountEditView } from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/account/edit/view";

jest.mock("@components/FormElements", () => {
  const actual = jest.requireActual("@components/FormElements");
  return {
    ...actual,
    GooglePlacesAutocomplete: () => <input data-testid="places" />,
  };
});

const baseFormData = {
  companyName: "Maple Leaf Plumbing Co.",
  businessType: "",
  yearsInBusiness: 0,
  registrationNumber: "",
  taxId: "",
  address: {},
  contactPerson: {},
  insuranceInfo: { coverageAmount: null },
  serviceAreas: { maxDistance: 0 },
  servicesOffered: {},
};

function renderView(
  overrides: Partial<React.ComponentProps<typeof VendorAccountEditView>> = {}
) {
  const props: React.ComponentProps<typeof VendorAccountEditView> = {
    uid: "vendor-1",
    isLoading: false,
    initialized: true,
    formData: baseFormData,
    fieldErrors: {},
    activeSection: "company",
    setActiveSection: jest.fn(),
    isSaving: false,
    handleChange: jest.fn(),
    handleNestedChange: jest.fn(),
    handleBack: jest.fn(),
    handleSave: jest.fn(),
    ...overrides,
  };
  render(<VendorAccountEditView {...props} />);
  return props;
}

const byId = (id: string) => document.getElementById(id) as HTMLInputElement;

describe("VendorAccountEditView (vendor portal)", () => {
  it("shows the loading state until initialized", () => {
    renderView({ initialized: false });
    expect(screen.getByText("Loading business profile...")).toBeInTheDocument();
  });

  describe("yearsInBusiness", () => {
    it("renders 0 as empty so the vendor can type a value", () => {
      renderView();
      expect(byId("yearsInBusiness").value).toBe("");
    });

    it("renders a non-zero value", () => {
      renderView({ formData: { ...baseFormData, yearsInBusiness: 12 } });
      expect(byId("yearsInBusiness").value).toBe("12");
    });

    it("reports typed values as numbers", () => {
      const props = renderView();
      fireEvent.change(byId("yearsInBusiness"), { target: { value: "7" } });
      expect(props.handleChange).toHaveBeenCalledWith("yearsInBusiness", 7);
    });

    it("reports a cleared field as 0", () => {
      const props = renderView({
        formData: { ...baseFormData, yearsInBusiness: 5 },
      });
      fireEvent.change(byId("yearsInBusiness"), { target: { value: "" } });
      expect(props.handleChange).toHaveBeenCalledWith("yearsInBusiness", 0);
    });
  });

  describe("service area maxDistance", () => {
    it("renders 0 as empty", () => {
      renderView({ activeSection: "services" });
      const input = byId("maxDistance");
      expect(input).toBeInTheDocument();
      expect(input.value).toBe("");
    });
  });

  describe("insurance expirationDate", () => {
    const withExpiry = (expirationDate: string | null) => ({
      activeSection: "insurance",
      formData: { ...baseFormData, insuranceInfo: { expirationDate } },
    });

    it("shows the stored expiry date", () => {
      renderView(withExpiry("2027-06-30T00:00:00.000Z"));
      expect(screen.getByText("Jun 30, 2027")).toBeInTheDocument();
    });

    it("sends a picked date as a UTC-midnight ISO datetime", () => {
      const props = renderView(withExpiry(null));
      fireEvent.click(
        byId("insuranceExpirationDate").querySelector("[role=button]")!
      );
      fireEvent.click(screen.getByText("Today"));

      const [section, field, value] = (props.handleNestedChange as jest.Mock)
        .mock.calls[0];
      expect([section, field]).toEqual(["insuranceInfo", "expirationDate"]);
      expect(value).toMatch(/^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/);
    });

    it("sends null when the date is cleared", () => {
      const props = renderView(withExpiry("2027-06-30T00:00:00.000Z"));
      fireEvent.click(screen.getByLabelText("Clear date"));
      expect(props.handleNestedChange).toHaveBeenCalledWith(
        "insuranceInfo",
        "expirationDate",
        null
      );
    });
  });

  describe("insurance coverageAmount", () => {
    it("renders a missing amount as empty and clears to undefined", () => {
      const props = renderView({
        activeSection: "insurance",
        formData: {
          ...baseFormData,
          insuranceInfo: { coverageAmount: 50000 },
        },
      });
      const input = byId("coverageAmount");
      expect(input.value).toBe("50000");

      fireEvent.change(input, { target: { value: "" } });
      expect(props.handleNestedChange).toHaveBeenCalledWith(
        "insuranceInfo",
        "coverageAmount",
        undefined
      );
    });
  });
});
