import React from "react";
import "@testing-library/jest-dom";
import { useAuth } from "@store/auth.store";
import { fireEvent, render, screen } from "@testing-library/react";
import { OnboardingFormStep } from "@app/(protectedRoutes)/onboarding/[cuid]/view/OnboardingFormStep";

const mockSubmit = jest.fn();

jest.mock("@store/auth.store", () => ({ useAuth: jest.fn() }));

jest.mock(
  "@app/(protectedRoutes)/onboarding/[cuid]/hooks/useCompleteOnboarding",
  () => ({
    useCompleteOnboarding: () => ({
      submit: mockSubmit,
      isSubmitting: false,
      isError: false,
    }),
  })
);

const renderAs = (role: string) => {
  (useAuth as jest.Mock).mockReturnValue({
    user: { client: { role, clientDisplayName: "Nacho Properties" } },
  });
  render(
    <OnboardingFormStep
      cuid="client-1"
      activeLease={null}
      onSuccess={jest.fn()}
    />
  );
};

describe("OnboardingFormStep", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("doesn't ask again for the consent and password the invitation collected", () => {
    renderAs("tenant");

    expect(screen.queryByText(/policies & consent/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/new password/i)).not.toBeInTheDocument();
  });

  it("completes setup without consent fields", () => {
    renderAs("tenant");

    fireEvent.click(screen.getByRole("button", { name: /complete setup/i }));

    expect(mockSubmit).toHaveBeenCalledWith({});
  });

  it("sends a vendor's business address", () => {
    renderAs("vendor");

    fireEvent.change(screen.getByLabelText(/full address/i), {
      target: { value: "12 King St W, Toronto, ON" },
    });
    fireEvent.click(screen.getByRole("button", { name: /complete setup/i }));

    expect(mockSubmit).toHaveBeenCalledWith({
      vendorAddress: { fullAddress: "12 King St W, Toronto, ON" },
    });
  });
});
