import React from "react";
import { authService } from "@services/auth";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";
import { TenantPaymentStep } from "@app/(protectedRoutes)/onboarding/[cuid]/view/TenantPaymentStep";

jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ user: { client: { clientDisplayName: "Lagos Homes" } } }),
}));
jest.mock("@services/auth", () => ({
  authService: { setupPaymentIntent: jest.fn() },
}));
jest.mock(
  "@app/(protectedRoutes)/onboarding/[cuid]/hooks/useTenantOnboardingPayment",
  () => ({
    useTenantOnboardingPayment: () => ({
      activeLease: null,
      isLoadingLease: false,
      chargeFirstPayment: jest.fn(),
      isCharging: false,
      isCharged: false,
      isChargeError: false,
      chargeResult: null,
    }),
  })
);

const mockSetup = authService.setupPaymentIntent as jest.Mock;

const renderStep = (onDashboard = jest.fn()) => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <TenantPaymentStep
        cuid="C1"
        paymentSetupComplete={false}
        onDashboard={onDashboard}
      />
    </QueryClientProvider>
  );
  return onDashboard;
};

describe("TenantPaymentStep — Paystack", () => {
  it("explains the first card payment saves the card instead of asking for a bank", async () => {
    mockSetup.mockResolvedValue({
      requiresSetup: false,
      reason: "card_saved_on_first_payment",
      paymentMethod: "auto-debit",
    });
    const onDashboard = renderStep();

    fireEvent.click(screen.getByText("Link Bank Account"));

    expect(await screen.findByText("Pay rent by card")).toBeInTheDocument();
    expect(
      screen.queryByText(/arrange rent payments directly/)
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Go to Dashboard"));
    await waitFor(() => expect(onDashboard).toHaveBeenCalled());
  });
});
