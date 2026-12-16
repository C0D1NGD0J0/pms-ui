import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { AccountVerificationBanner } from "@components/AccountVerificationBanner";

const mockPush = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ client: { cuid: "C1" } }),
}));
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({ isSuperAdmin: true }),
}));

describe("AccountVerificationBanner", () => {
  beforeEach(() => jest.clearAllMocks());

  it("sends a Paystack account to add its payout bank account", () => {
    render(
      <AccountVerificationBanner
        isVerified={false}
        gracePeriodExpired={false}
        daysRemaining={3}
        method="bank_account"
      />
    );

    expect(
      screen.getByText("Add your payout bank account")
    ).toBeInTheDocument();
    expect(screen.getByText(/3 days left/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Add bank account"));
    expect(mockPush).toHaveBeenCalledWith(
      "/client/C1/account_settings?activeTab=payment"
    );
  });

  it("keeps identity verification for Stripe accounts", () => {
    render(
      <AccountVerificationBanner
        isVerified={false}
        gracePeriodExpired={false}
        daysRemaining={3}
        method="identity"
      />
    );

    expect(screen.getByText("Please Verify Your Account")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Verify Account"));
    expect(mockPush).toHaveBeenCalledWith(
      "/client/C1/account_settings?activeTab=identification"
    );
  });
});
