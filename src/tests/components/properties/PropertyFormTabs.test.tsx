import React from "react";
import { useForm } from "@mantine/form";
import { render } from "@tests/utils/test-utils";
import { fireEvent } from "@testing-library/react";
import { PropertyFormValues } from "@interfaces/property.interface";
import { defaultPropertyValues } from "@interfaces/property.interface";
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

  it.each(["totalArea"])("renders %s as empty instead of 0", (id) => {
    render(<Harness />);
    expect(input(id).value).toBe("");
  });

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

  it.each(["purchasePrice"])("renders %s as empty instead of 0", (id) => {
    render(<Harness />);
    expect(input(id).value).toBe("");
  });
});
