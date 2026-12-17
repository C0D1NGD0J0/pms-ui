import React from "react";
import "@testing-library/jest-dom";
import { renderHook, render, screen } from "@testing-library/react";
import type { FacilityLedgerEntry } from "@interfaces/facility.interface";
import {
  FacilityLedgerTable,
  FacilityBalanceCard,
  useFacilitySpending,
  OwnerUnitPage,
} from "@components/Facility";

// Keys come back as-is, so assertions read the translation key
jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const entry = (
  overrides: Partial<FacilityLedgerEntry> = {}
): FacilityLedgerEntry => ({
  _id: "1",
  fleuid: "FL1",
  type: "adjustment",
  amountInCents: -2500,
  description: "Diesel top-up",
  createdAt: "2026-01-05T00:00:00.000Z",
  currency: "NGN",
  reason: "Meter fixed",
  ...overrides,
});

describe("FacilityBalanceCard", () => {
  it("shows the balance with the status as text for residents", () => {
    render(
      <FacilityBalanceCard
        balanceInCents={-1000}
        status="owing"
        currency="USD"
      />
    );
    expect(screen.getByText("lease.balance")).toBeInTheDocument();
    expect(screen.getByText("status.owing")).toBeInTheDocument();
    expect(document.querySelector(".card--danger")).toBeInTheDocument();
  });
});

describe("FacilityLedgerTable", () => {
  const renderTable = (audience: "staff" | "resident") =>
    render(
      <FacilityLedgerTable
        audience={audience}
        entries={[entry()]}
        currency="NGN"
        page={1}
        total={1}
        onPageChange={jest.fn()}
      />
    );

  it("gives staff a type column and the adjustment reason", () => {
    renderTable("staff");
    expect(screen.getByText("lease.type")).toBeInTheDocument();
    expect(screen.getByText("Meter fixed")).toBeInTheDocument();
  });

  it("shows residents the entry type under the description instead", () => {
    renderTable("resident");
    expect(screen.queryByText("lease.type")).not.toBeInTheDocument();
    expect(screen.queryByText("Meter fixed")).not.toBeInTheDocument();
    expect(screen.getByText("entryTypes.adjustment")).toBeInTheDocument();
  });
});

describe("useFacilitySpending", () => {
  it("turns category totals into whole-percent slices, skipping empty ones", () => {
    const { result } = renderHook(() =>
      useFacilitySpending({ diesel: 3000, water: 1000, power: 0 })
    );
    expect(result.current).toEqual([
      { name: "categories.diesel", value: 75, amount: 3000 },
      { name: "categories.water", value: 25, amount: 1000 },
    ]);
  });
});

describe("OwnerUnitPage", () => {
  const props = {
    title: "My unit",
    unitOptions: [
      { value: "P1", label: "Palm · 1A" },
      { value: "P2", label: "Palm · 2B" },
    ],
    selectedPuid: "P1",
    changeUnit: jest.fn(),
    empty: { icon: "bx-home", title: "No unit", description: "Ask your PM" },
  };

  it("shows the unit picker and the page once loaded", () => {
    render(
      <OwnerUnitPage {...props} isLoading={false} isEmpty={false}>
        <p>Unit details</p>
      </OwnerUnitPage>
    );
    expect(screen.getByText("Unit details")).toBeInTheDocument();
    expect(screen.getByText("Palm · 1A")).toBeInTheDocument();
  });

  it("shows the empty state instead of the page", () => {
    render(
      <OwnerUnitPage {...props} isLoading={false} isEmpty>
        <p>Unit details</p>
      </OwnerUnitPage>
    );
    expect(screen.getByText("No unit")).toBeInTheDocument();
    expect(screen.queryByText("Unit details")).not.toBeInTheDocument();
  });

  it("hides the picker for an owner with one unit", () => {
    render(
      <OwnerUnitPage
        {...props}
        unitOptions={[props.unitOptions[0]]}
        isLoading={false}
        isEmpty={false}
      >
        <p>Unit details</p>
      </OwnerUnitPage>
    );
    expect(screen.queryByText("Palm · 1A")).not.toBeInTheDocument();
  });
});
