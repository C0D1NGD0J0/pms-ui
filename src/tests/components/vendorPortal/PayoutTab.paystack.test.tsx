import React from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { PayoutTab } from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/account/components/PayoutTab";

let mockBankPayout: {
  provider: string | null;
  account: unknown;
  isLoading: boolean;
} = { provider: "paystack", account: null, isLoading: false };
const mockSection = jest.fn();

jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/usePayoutBankAccount",
  () => ({ usePayoutAccount: () => mockBankPayout })
);
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/components/PayoutBankAccountSection",
  () => ({
    PayoutBankAccountSection: (props: Record<string, unknown>) => {
      mockSection(props);
      return <div>Bank account form</div>;
    },
  })
);
jest.mock(
  "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/dashboard/hooks/useVendorPayoutActions",
  () => ({
    useVendorPayoutActions: () => ({
      initiateOnboarding: jest.fn(),
      isInitiating: false,
      openDashboard: jest.fn(),
      isDashboardLoading: false,
    }),
  })
);
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({
    user: { vendorInfo: { payoutAccount: { isSetup: false } } },
  }),
}));

describe("Vendor PayoutTab", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows the bank account form for a Nigerian client, for this vendor", () => {
    mockBankPayout = { provider: "paystack", account: null, isLoading: false };
    render(<PayoutTab cuid="C1" vuid="V1" uid="U1" />);

    expect(screen.getByText("Bank account form")).toBeInTheDocument();
    expect(mockSection).toHaveBeenCalledWith(
      expect.objectContaining({ cuid: "C1", vuid: "V1", account: null })
    );
    expect(screen.queryByText("Set Up Payouts")).not.toBeInTheDocument();
  });

  it("keeps the Stripe setup for other clients", () => {
    mockBankPayout = { provider: "stripe", account: null, isLoading: false };
    render(<PayoutTab cuid="C1" vuid="V1" uid="U1" />);

    expect(screen.getByText("Set Up Payouts")).toBeInTheDocument();
    expect(screen.queryByText("Bank account form")).not.toBeInTheDocument();
  });
});
