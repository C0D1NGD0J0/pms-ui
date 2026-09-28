import React from "react";
import { useForm } from "@mantine/form";
import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { PropertyFormValues } from "@interfaces/property.interface";
import { defaultPropertyValues } from "@interfaces/property.interface";
import { OwnerTab } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/OwnerTab";
import { FinancialTab } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/FinancialTab";
import { PropertyInfoTab } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/PropertyInfoTab";

let latestValues: PropertyFormValues;

function useTestForm(overrides: Partial<PropertyFormValues> = {}) {
  const form = useForm<PropertyFormValues>({
    initialValues: {
      ...defaultPropertyValues,
      propertyType: "house",
      specifications: {
        totalArea: 0,
        lotSize: 0,
        bedrooms: 0,
        bathrooms: 0,
        floors: 1,
        garageSpaces: 0,
        maxOccupants: 1,
      },
      financialDetails: {
        purchasePrice: 0,
        purchaseDate: "",
        marketValue: 0,
        propertyTax: 0,
        lastAssessmentDate: "",
      },
      ...overrides,
    } as PropertyFormValues,
  });
  latestValues = form.values;
  return form;
}

const input = (id: string) => document.getElementById(id) as HTMLInputElement;

describe("PropertyInfoTab — number inputs", () => {
  function Harness() {
    const form = useTestForm();
    return (
      <PropertyInfoTab
        permission={{} as any}
        propertyForm={form}
        formConfig={{ occupancyStatuses: [] }}
        handleOnChange={jest.fn()}
        propertyTypeOptions={[]}
        propertyStatusOptions={[]}
      />
    );
  }

  it.each(["totalArea", "lotSize", "bedrooms", "bathrooms", "garageSpaces"])(
    "renders %s as empty instead of 0",
    (id) => {
      render(<Harness />);
      expect(input(id).value).toBe("");
    }
  );

  it("still shows non-zero defaults", () => {
    render(<Harness />);
    expect(input("floors").value).toBe("1");
    expect(input("maxOccupants").value).toBe("1");
  });

  it("stores a typed value as a number", () => {
    render(<Harness />);
    fireEvent.change(input("totalArea"), { target: { value: "32000" } });
    expect(latestValues.specifications.totalArea).toBe(32000);
    expect(input("totalArea").value).toBe("32000");
  });

  it("can be cleared back to empty without snapping to 0 in the field", () => {
    render(<Harness />);
    fireEvent.change(input("bedrooms"), { target: { value: "3" } });
    fireEvent.change(input("bedrooms"), { target: { value: "" } });
    expect(input("bedrooms").value).toBe("");
    expect(latestValues.specifications.bedrooms).toBe(0);
  });
});

describe("FinancialTab — number inputs", () => {
  function Harness() {
    const form = useTestForm();
    return (
      <FinancialTab
        permission={{} as any}
        form={form as any}
        handleOnChange={jest.fn()}
        currencyOptions={[]}
      />
    );
  }

  it.each(["purchasePrice", "marketValue", "propertyTax"])(
    "renders %s as empty instead of 0",
    (id) => {
      render(<Harness />);
      expect(input(id).value).toBe("");
    }
  );
});

describe("OwnerTab", () => {
  function Harness({
    ownerType,
    handleOnChange = jest.fn(),
  }: {
    ownerType: "company_owned" | "external_owner" | "self_owned";
    handleOnChange?: jest.Mock;
  }) {
    const form = useTestForm({
      owner: { type: ownerType, name: "", email: "", phone: "", notes: "" },
      authorization: { isActive: true, expiresAt: "", notes: "" },
    } as any);
    return (
      <OwnerTab
        permission={{} as any}
        form={form as any}
        handleOnChange={handleOnChange}
      />
    );
  }

  it("no longer renders a Tax ID field", () => {
    render(<Harness ownerType="external_owner" />);
    expect(screen.queryByText("Tax ID")).not.toBeInTheDocument();
    expect(document.getElementById("ownerTaxId")).toBeNull();
  });

  it("renders owner details fields", () => {
    render(<Harness ownerType="self_owned" />);
    expect(input("ownerName")).toBeInTheDocument();
    expect(input("ownerEmail")).toBeInTheDocument();
    expect(input("ownerPhone")).toBeInTheDocument();
    expect(document.getElementById("ownerNotes")).toBeInTheDocument();
  });

  it.each(["company_owned", "self_owned"] as const)(
    "hides the Management Authorization section for %s",
    (ownerType) => {
      render(<Harness ownerType={ownerType} />);
      expect(
        screen.queryByText("Management Authorization")
      ).not.toBeInTheDocument();
    }
  );

  it("shows the Management Authorization section for external_owner", () => {
    render(<Harness ownerType="external_owner" />);
    expect(screen.getByText("Management Authorization")).toBeInTheDocument();
    expect(screen.getByText("Authorization Active")).toBeInTheDocument();
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
  });

  it("toggling authorization stores a boolean", () => {
    render(<Harness ownerType="external_owner" />);
    fireEvent.click(screen.getByRole("switch"));
    expect(latestValues.authorization?.isActive).toBe(false);
  });

  it("keeps latest form values reachable for assertions", () => {
    render(<Harness ownerType="external_owner" />);
    expect(latestValues.owner?.type).toBe("external_owner");
  });
});
