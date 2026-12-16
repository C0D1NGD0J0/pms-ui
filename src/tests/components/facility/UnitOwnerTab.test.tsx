import React from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import type { FacilityUnitOwner } from "@interfaces/facility.interface";
import { UnitOwnerTab } from "@app/(protectedRoutes)/properties/[cuid]/[pid]/units/[puid]/components/UnitOwnerTab";

// Keys come back as-is, so assertions read the translation key
jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

let mockUnitOwner: FacilityUnitOwner | undefined;
const mockPropertyFacility = {
  data: {
    currency: "NGN",
    settings: {
      items: [
        {
          key: "SEC",
          name: "Security",
          category: "security",
          kind: "fixed",
          amountInCents: 500000,
        },
      ],
    },
  },
};
jest.mock("@hooks/useFacility", () => ({
  useUnitOwner: () => ({ data: mockUnitOwner, isLoading: false }),
  // One stable object, as React Query returns between renders
  usePropertyFacility: () => mockPropertyFacility,
  useUpdateOwnerBilling: () => ({ mutate: jest.fn(), isPending: false }),
}));

// The wallet itself is the shared lease/owner wallet tab, tested on its own
jest.mock(
  "@app/(protectedRoutes)/leases/[cuid]/components/FacilityTab",
  () => ({
    FacilityTab: ({ wallet }: { wallet: { puid: string } }) => (
      <div data-testid="wallet">{wallet.puid}</div>
    ),
  })
);

const unitOwner = (
  overrides: Partial<FacilityUnitOwner> = {}
): FacilityUnitOwner => ({
  puid: "PUID5",
  owner: {
    name: "Ada Okafor",
    email: "ada@example.com",
    phone: null,
    linked: true,
  },
  facility: {
    enabled: true,
    overrides: [],
    acceptedPaymentMethod: "bank-transfer",
    paymentInstructions: null,
    accountId: "WALLET1",
    enrolledAt: "2026-12-01T00:00:00.000Z",
    settledAt: null,
  },
  ...overrides,
});

const renderTab = (canManage = true) =>
  render(
    <UnitOwnerTab cuid="CUID1" pid="PID1" puid="PUID5" canManage={canManage} />
  );

describe("UnitOwnerTab (staff unit page)", () => {
  it("offers to invite an owner when the unit has none", () => {
    mockUnitOwner = unitOwner({ owner: null });

    renderTab();

    expect(screen.getByText("owner.noOwnerTitle")).toBeInTheDocument();
    expect(screen.getByText("owner.inviteOwner")).toBeInTheDocument();
  });

  it("shows the owner, their billing settings and wallet", () => {
    mockUnitOwner = unitOwner();

    renderTab();

    expect(screen.getByText("Ada Okafor")).toBeInTheDocument();
    expect(screen.getByText("owner.linked")).toBeInTheDocument();
    expect(screen.getByText("owner.billingEnabled")).toBeInTheDocument();
    expect(screen.getByLabelText("Security")).toBeInTheDocument();
    expect(screen.getByTestId("wallet")).toHaveTextContent("PUID5");
  });

  it("waits for the owner to accept their invite before billing", () => {
    mockUnitOwner = unitOwner({
      owner: { name: "Ada Okafor", email: null, phone: null, linked: false },
      facility: { ...unitOwner().facility, enabled: false, accountId: null },
    });

    renderTab();

    expect(screen.getByText("owner.billingNeedsLink")).toBeInTheDocument();
    expect(screen.queryByText("owner.billingEnabled")).not.toBeInTheDocument();
    expect(screen.queryByTestId("wallet")).not.toBeInTheDocument();
  });

  it("hides the save button from staff who can't manage billing", () => {
    mockUnitOwner = unitOwner();

    renderTab(false);

    expect(screen.queryByText("owner.saveBilling")).not.toBeInTheDocument();
  });
});
