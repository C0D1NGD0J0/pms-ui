import React from "react";
import { render, screen } from "@testing-library/react";
import type { OwnedUnit } from "@interfaces/facility.interface";
import { MyUnitView } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/my-unit/view";

// Keys come back as-is, so assertions read the translation key
jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const mockWalletOn = jest.fn(() => true);
jest.mock("@hooks/useFacilityAccess", () => ({
  useFacilityAccess: () => ({ walletOn: mockWalletOn() }),
}));

const ownedUnit = (overrides: Partial<OwnedUnit> = {}): OwnedUnit => ({
  puid: "UNIT00000005",
  unitNumber: "5",
  unitType: "residential",
  floor: 2,
  totalArea: 85,
  bedrooms: 2,
  bathrooms: null,
  property: {
    pid: "PROP00000001",
    name: "Sunrise Apartments",
    address: "12 Admiralty Way, Lekki",
    manager: {
      fullName: "Tunde Okoro",
      email: "tunde@example.com",
      phoneNumber: null,
    },
  },
  facility: {
    enabled: true,
    currency: "NGN",
    balanceInCents: 4250000,
    billingFrequency: "quarterly",
    items: [
      {
        key: "SEC",
        name: "Security",
        category: "security",
        kind: "fixed",
        amountInCents: 500000,
      },
      {
        key: "DSL",
        name: "Diesel",
        category: "diesel",
        kind: "variable",
        amountInCents: 2000000,
      },
    ],
  } as OwnedUnit["facility"],
  ...overrides,
});

const renderView = (unit: OwnedUnit | undefined, isLoading = false) =>
  render(
    <MyUnitView
      unit={unit}
      unitOptions={[]}
      selectedPuid={unit?.puid ?? ""}
      changeUnit={jest.fn()}
      isLoading={isLoading}
    />
  );

describe("MyUnitView (unit owner portal)", () => {
  it("shows the unit and property details the PM recorded", () => {
    renderView(ownedUnit());

    expect(screen.getByText("Sunrise Apartments")).toBeInTheDocument();
    expect(screen.getByText("12 Admiralty Way, Lekki")).toBeInTheDocument();
    expect(screen.getByText("Tunde Okoro")).toBeInTheDocument();
  });

  it("shows 'not provided' for details the PM never filled in", () => {
    renderView(ownedUnit());

    // bathrooms and the manager's phone are missing
    expect(screen.getAllByText("notProvided")).toHaveLength(2);
  });

  it("lists the services billed to the unit", () => {
    renderView(ownedUnit());

    expect(screen.getByText(/Security/)).toBeInTheDocument();
    expect(screen.getByText(/Diesel/)).toBeInTheDocument();
  });

  it("hides the billed items when the facility wallet is off", () => {
    mockWalletOn.mockReturnValueOnce(false);
    renderView(ownedUnit());

    expect(screen.queryByText("billedItems")).not.toBeInTheDocument();
    expect(screen.queryByText(/Security/)).not.toBeInTheDocument();
  });

  it("explains when no unit is linked yet", () => {
    renderView(undefined);

    expect(screen.getByText("emptyTitle")).toBeInTheDocument();
  });
});
