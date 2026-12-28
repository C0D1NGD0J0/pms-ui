import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import type {
  FacilityUnitBalance,
  FacilityChargeRound,
  FacilityItem,
} from "@interfaces/facility.interface";
import { ChargeUnitsModal } from "@app/(protectedRoutes)/properties/[cuid]/[pid]/components/facility/ChargeUnitsModal";

const mockSaveCharges = jest.fn();
const mockUsePropertyExpenses = jest.fn();
jest.mock("@hooks/useFacility", () => ({
  useSaveFacilityChargeRound: () => ({
    mutate: mockSaveCharges,
    isPending: false,
  }),
  usePropertyExpenses: (...args: unknown[]) => {
    mockUsePropertyExpenses(...args);
    return {
      data: [
        {
          expuid: "EXP1",
          description: "Diesel, 200 litres",
          amount: 30000,
          currency: "NGN",
        },
      ],
    };
  },
}));

const mockHasFeature = jest.fn();
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({ hasFeature: mockHasFeature }),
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

const renderModal = (editingRound?: FacilityChargeRound) =>
  render(
    <ChargeUnitsModal
      editingRound={editingRound}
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
  beforeEach(() => {
    mockSaveCharges.mockClear();
    mockUsePropertyExpenses.mockClear();
    mockHasFeature.mockReturnValue(true);
  });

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

  it("opens a past round filled in and replaces it when saved", () => {
    renderModal({
      batchId: "BATCH1",
      itemKey: "DIESEL1",
      description: "Diesel, March",
      createdAt: "2026-12-01T00:00:00.000Z",
      isMeterRound: false,
      expuid: null,
      totalInCents: 15000,
      charges: [
        { accountId: "LUID-A1", amountInCents: 10000 },
        { accountId: "LUID-A2", amountInCents: 5000 },
      ],
    });

    expect(screen.getByText("Edit charge round")).toBeInTheDocument();
    expect(amountInput("A1")).toHaveValue(100);
    fireEvent.change(amountInput("A2"), { target: { value: "60" } });
    fireEvent.submit(document.getElementById("facility-charge-form")!);

    expect(mockSaveCharges).toHaveBeenCalledWith({
      batchId: "BATCH1",
      itemKey: "DIESEL1",
      description: "Diesel, March",
      charges: [
        { accountId: "LUID-A1", amountInCents: 10000 },
        { accountId: "LUID-A2", amountInCents: 6000 },
      ],
    });
  });

  it("links an expense: fills the total to split and sends it with the round", () => {
    renderModal();

    fireEvent.click(document.getElementById("expuid")!);
    fireEvent.click(screen.getByRole("option", { name: /Diesel, 200 litres/ }));
    expect(document.getElementById("helperAmount")).toHaveValue(300);
    expect(document.getElementById("description")).toHaveValue(
      "Diesel, 200 litres"
    );

    fireEvent.click(document.getElementById("itemKey")!);
    fireEvent.click(screen.getByRole("option", { name: "Generator diesel" }));
    fireEvent.click(screen.getByText("Split equally"));
    fireEvent.submit(document.getElementById("facility-charge-form")!);

    expect(mockSaveCharges).toHaveBeenCalledWith(
      expect.objectContaining({ expuid: "EXP1", itemKey: "DIESEL1" })
    );
    const { charges } = mockSaveCharges.mock.calls[0][0];
    expect(
      charges.reduce(
        (sum: number, charge: { amountInCents: number }) =>
          sum + charge.amountInCents,
        0
      )
    ).toBe(30000);
  });

  it("hides expense linking and skips the expense query without expense tracking", () => {
    mockHasFeature.mockImplementation(
      (key: string) => key !== "expenseTracking"
    );
    renderModal();

    expect(document.getElementById("expuid")).not.toBeInTheDocument();
    expect(mockUsePropertyExpenses).toHaveBeenLastCalledWith(
      "CUID1",
      "PID1",
      false
    );
  });
});
