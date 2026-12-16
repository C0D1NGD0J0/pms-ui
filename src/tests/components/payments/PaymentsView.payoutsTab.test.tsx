import React from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { PaymentsView } from "@app/(protectedRoutes)/payments/[cuid]/view";

jest.mock("@components/PageElements", () => ({ PageHeader: () => null }));
jest.mock("@hooks/contexts", () => ({
  useEntitlements: () => ({ hasFeature: () => false }),
}));
// Only the tab list matters here
jest.mock(
  "@app/(protectedRoutes)/payments/[cuid]/components/PaymentsSidebar",
  () => ({
    PaymentsSidebar: ({
      tabs,
    }: {
      tabs: { key: string; isVisible: boolean }[];
    }) => (
      <ul>
        {tabs
          .filter((tab) => tab.isVisible)
          .map((tab) => (
            <li key={tab.key}>{tab.key}</li>
          ))}
      </ul>
    ),
  })
);
jest.mock(
  "@app/(protectedRoutes)/payments/[cuid]/components/PaymentsTab",
  () => ({
    PaymentsTab: () => null,
  })
);

const renderAs = (permission: Record<string, unknown>) =>
  render(
    <PaymentsView
      cuid="C1"
      stats={null}
      currency="NGN"
      isLoading={false}
      monthExpenses={null}
      permission={
        {
          canViewPayments: () => true,
          isManagerOrAbove: true,
          inDepartment: () => true,
          isSuperAdmin: false,
          ...permission,
        } as any
      }
    />
  );

describe("PaymentsView — Payouts tab", () => {
  it("is shown to the account owner", () => {
    renderAs({ isSuperAdmin: true });

    expect(screen.getByText("payouts")).toBeInTheDocument();
  });

  it("is hidden from accounting staff, who can't load payout data", () => {
    renderAs({ isSuperAdmin: false, inDepartment: () => true });

    expect(screen.queryByText("payouts")).not.toBeInTheDocument();
    expect(screen.getByText("rent-payments")).toBeInTheDocument();
  });
});
