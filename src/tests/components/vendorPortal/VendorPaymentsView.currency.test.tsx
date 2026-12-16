import React from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { VendorPaymentsView } from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/payments/view";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("VendorPaymentsView — currency", () => {
  it("shows each job's amount in its own currency", () => {
    render(
      <VendorPaymentsView
        cuid="C1"
        uid="U1"
        isPrimaryVendor
        earningsIsLoading={false}
        earningItems={[
          {
            invuid: "INV1",
            mruid: "MR1",
            title: "Roof repair",
            amountInCents: 5000000,
            currency: "NGN",
            status: "pending",
            createdAt: "2026-12-01",
          },
        ]}
        totalPaidDisplay="₦0.00"
        pendingPayoutDisplay="₦50,000.00"
        expectedEarningsDisplay="₦50,000.00"
        showPayoutSetup={false}
        showSetupModal={false}
        setShowSetupModal={jest.fn()}
        initiateOnboarding={jest.fn()}
        isInitiating={false}
      />
    );

    expect(screen.getAllByText(/₦\s?50,000/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/\$50,000/)).not.toBeInTheDocument();
  });
});
