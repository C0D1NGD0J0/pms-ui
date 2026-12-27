import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { AccountVerificationBanner } from "@components/AccountVerificationBanner";

const mockPush = jest.fn();
let mockIsSuperAdmin = true;

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ client: { cuid: "C1" } }),
}));
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({ isSuperAdmin: mockIsSuperAdmin }),
}));

const unverified = {
  isVerified: false,
  gracePeriodExpired: false,
  daysRemaining: 3,
  method: "identity" as const,
};

describe("AccountVerificationBanner", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
    mockIsSuperAdmin = true;
  });

  it("sends a Paystack account to add its payout bank account", () => {
    render(<AccountVerificationBanner {...unverified} method="bank_account" />);

    expect(
      screen.getByText("Add your payout bank account")
    ).toBeInTheDocument();
    expect(screen.getByText(/pauses in 3 days/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Add bank account"));
    expect(mockPush).toHaveBeenCalledWith(
      "/client/C1/account_settings?activeTab=payment"
    );
  });

  it("says what to upload, what is unavailable and when properties pause", () => {
    render(<AccountVerificationBanner {...unverified} />);

    expect(screen.getByText("Verify your identity")).toBeInTheDocument();
    expect(
      screen.getByText(/driver's licence, passport or national ID card/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/payments, payouts, lease activation/)
    ).toBeInTheDocument();
    expect(screen.getByText(/pauses in 3 days/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Verify now"));
    expect(mockPush).toHaveBeenCalledWith(
      "/client/C1/account_settings?activeTab=profile"
    );
  });

  it("shows a started session as unfinished, not failed", () => {
    render(<AccountVerificationBanner {...unverified} status="created" />);

    expect(
      screen.getByText("Finish verifying your identity")
    ).toBeInTheDocument();
    expect(screen.getByText("Continue verification")).toBeInTheDocument();
    expect(
      screen.queryByText("Your ID couldn't be verified")
    ).not.toBeInTheDocument();
  });

  it("tells the owner to wait while Stripe checks the document", () => {
    render(<AccountVerificationBanner {...unverified} status="processing" />);

    expect(screen.getByText("We're checking your ID")).toBeInTheDocument();
    expect(screen.queryByText("Verify now")).not.toBeInTheDocument();
  });

  it("explains why the check failed", () => {
    render(
      <AccountVerificationBanner
        {...unverified}
        status="requires_input"
        lastError="document_expired"
      />
    );

    expect(
      screen.getByText("Your ID couldn't be verified")
    ).toBeInTheDocument();
    expect(screen.getByText(/The ID has expired/)).toBeInTheDocument();
    expect(screen.getByText("Try again")).toBeInTheDocument();
  });

  it("falls back to a general reason for an unknown Stripe error", () => {
    render(
      <AccountVerificationBanner
        {...unverified}
        status="requires_input"
        lastError="something_new"
      />
    );

    expect(screen.getByText(/could not be verified/)).toBeInTheDocument();
  });

  it("floats, and stays closed after dismissing until the state changes", () => {
    const { container, rerender } = render(
      <AccountVerificationBanner {...unverified} />
    );

    expect(container.querySelector(".floating-banner")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /dismiss|close/i }));
    expect(screen.queryByText("Verify your identity")).not.toBeInTheDocument();

    rerender(<AccountVerificationBanner {...unverified} />);
    expect(screen.queryByText("Verify your identity")).not.toBeInTheDocument();

    rerender(<AccountVerificationBanner {...unverified} status="processing" />);
    expect(screen.getByText("We're checking your ID")).toBeInTheDocument();
  });

  it("can't be dismissed once the deadline has passed", () => {
    render(
      <AccountVerificationBanner
        {...unverified}
        gracePeriodExpired
        daysRemaining={0}
      />
    );

    expect(
      screen.getByText("Verify your account to keep going")
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /dismiss|close/i })
    ).not.toBeInTheDocument();
  });

  it("tells staff who can verify the account", () => {
    mockIsSuperAdmin = false;
    render(<AccountVerificationBanner {...unverified} />);

    expect(
      screen.getByText("This account isn't verified yet")
    ).toBeInTheDocument();
    expect(screen.queryByText("Verify now")).not.toBeInTheDocument();
  });

  it("renders nothing once verified", () => {
    const { container } = render(
      <AccountVerificationBanner {...unverified} isVerified />
    );
    expect(container).toBeEmptyDOMElement();
  });
});
