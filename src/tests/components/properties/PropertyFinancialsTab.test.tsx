import "@testing-library/jest-dom";
import React from "react";
import { render, screen } from "@testing-library/react";
import { IPropertyDocument } from "@interfaces/property.interface";
import { PropertyFinancialsTab } from "@app/(protectedRoutes)/properties/[cuid]/[pid]/components/PropertyFinancialsTab";

const buildProperty = (overrides: Partial<IPropertyDocument> = {}) =>
  ({
    fees: {
      currency: "USD",
      rentAmount: "2650.00",
      securityDeposit: "2650.00",
      managementFees: "0.00",
    },
    financialDetails: {
      purchasePrice: 450000,
      purchaseDate: "2021-06-15",
      marketValue: 0,
      propertyTax: 0,
      lastAssessmentDate: "",
    },
    ...overrides,
  }) as IPropertyDocument;

describe("PropertyFinancialsTab", () => {
  it("shows the rent, fees and valuation figures that are set", () => {
    render(<PropertyFinancialsTab property={buildProperty()} />);

    expect(screen.getByText("$2,650.00/month")).toBeInTheDocument();
    expect(screen.getByText("$2,650.00")).toBeInTheDocument();
    expect(screen.getByText("$450,000.00")).toBeInTheDocument();
  });

  it("labels empty figures as not set instead of hiding them", () => {
    render(<PropertyFinancialsTab property={buildProperty()} />);

    // management fee, market value, property tax, last assessment date
    expect(screen.getAllByText("Not set")).toHaveLength(4);
    expect(screen.getByText("Management Fees:")).toBeInTheDocument();
    expect(screen.getByText("Market Value:")).toBeInTheDocument();
  });
});
