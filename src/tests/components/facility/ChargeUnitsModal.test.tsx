import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import type {
  FacilityUnitBalance,
  FacilityItem,
} from "@interfaces/facility.interface";
import { ChargeUnitsModal } from "@app/(protectedRoutes)/properties/[cuid]/[pid]/components/facility/ChargeUnitsModal";

const mockSaveCharges = jest.fn();
jest.mock("@hooks/useFacility", () => ({
  useChargeFacilityUnits: () => ({
    mutate: mockSaveCharges,
    isPending: false,
  }),
}));

const items: FacilityItem[] = [
  {
    key: "DIESEL1",
    name: "Generator diesel",
    category: "diesel",
    kind: "variable",
    amountInCents: 50000,
  },
  {
    key: "WATER1",
    name: "Borehole water",
    category: "water",
    kind: "metered",
    amountInCents: 0,
    meter: { unitLabel: "m³", ratePerUnitInCents: 33500 },
  },
];

const units: FacilityUnitBalance[] = ["A1", "A2", "A3"].map((unit) => ({
  accountId: `LUID-${unit}`,
  accountType: "lease",
  luid: `LUID-${unit}`,
  puid: null,
  unitNumber: unit,
  billedName: `Tenant ${unit}`,
  balanceInCents: 10000,
  status: "healthy",
}));

const renderModal = () =>
  render(
    <ChargeUnitsModal
      cuid="CUID1"
      pid="PID1"
      items={items}
      units={units}
      currency="NGN"
      isOpen={true}
      onClose={jest.fn()}
    />
  );

const amountInput = (unit: string) =>
  document.getElementById(`charge-LUID-${unit}`) as HTMLInputElement;

describe("ChargeUnitsModal", () => {
  beforeEach(() => mockSaveCharges.mockClear());

  it("only offers non-metered facilities, since metered ones come from readings", () => {
    renderModal();

    fireEvent.click(document.getElementById("itemKey")!);
    expect(
      screen.getByRole("option", { name: "Generator diesel" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Borehole water" })
    ).not.toBeInTheDocument();
  });

  it("splits a total equally in whole cents, the first units taking the leftover", () => {
    renderModal();

    fireEvent.change(document.getElementById("helperAmount")!, {
      target: { value: "100" },
    });
    fireEvent.click(screen.getByText("Split equally"));

    expect(amountInput("A1")).toHaveValue(33.34);
    expect(amountInput("A2")).toHaveValue(33.33);
    expect(amountInput("A3")).toHaveValue(33.33);
  });

  it("charges only the units with an amount", () => {
    renderModal();

    fireEvent.click(document.getElementById("itemKey")!);
    fireEvent.click(screen.getByRole("option", { name: "Generator diesel" }));
    fireEvent.change(document.getElementById("description")!, {
      target: { value: "Diesel, 200 litres" },
    });
    fireEvent.change(amountInput("A1"), { target: { value: "120.50" } });
    fireEvent.change(amountInput("A3"), { target: { value: "80" } });
    fireEvent.submit(document.getElementById("facility-charge-form")!);

    expect(mockSaveCharges).toHaveBeenCalledWith({
      itemKey: "DIESEL1",
      description: "Diesel, 200 litres",
      charges: [
        { accountId: "LUID-A1", amountInCents: 12050 },
        { accountId: "LUID-A3", amountInCents: 8000 },
      ],
    });
  });

  it("refuses to save when no unit has an amount", () => {
    renderModal();

    fireEvent.click(document.getElementById("itemKey")!);
    fireEvent.click(screen.getByRole("option", { name: "Generator diesel" }));
    fireEvent.change(document.getElementById("description")!, {
      target: { value: "Diesel" },
    });
    fireEvent.submit(document.getElementById("facility-charge-form")!);

    expect(mockSaveCharges).not.toHaveBeenCalled();
    expect(
      screen.getByText("Enter an amount for at least one unit")
    ).toBeInTheDocument();
  });
});
