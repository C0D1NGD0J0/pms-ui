import React from "react";
import { render, screen } from "@testing-library/react";
import { PaymentMethodCard } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/components/PaymentMethodCard";

const props = {
  isLoading: false,
  onUpdate: jest.fn(),
  onAddCard: jest.fn(),
  onRemove: jest.fn(),
  isUpdating: false,
  onlinePaymentsEnabled: true,
};

describe("PaymentMethodCard — Paystack", () => {
  it("shows the saved card once, with no bank account or backup card panels", () => {
    render(
      <PaymentMethodCard
        {...props}
        paymentMethod={{
          hasPaymentMethod: true,
          provider: "paystack",
          card: { hasCard: true, brand: "visa", last4: "4081" },
        }}
      />
    );

    expect(screen.getByText("Visa ···· 4081")).toBeInTheDocument();
    expect(screen.getByText("Used for automatic payments")).toBeInTheDocument();
    expect(screen.queryByText("Bank Account")).not.toBeInTheDocument();
    expect(screen.queryByText("Backup Card")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("explains the card is saved on the first card payment", () => {
    render(
      <PaymentMethodCard
        {...props}
        paymentMethod={{
          hasPaymentMethod: false,
          provider: "paystack",
          card: { hasCard: false },
        }}
      />
    );

    expect(screen.getByText("No card saved yet")).toBeInTheDocument();
    expect(screen.queryByText("Add Card")).not.toBeInTheDocument();
  });

  it("keeps the bank and backup card panels for Stripe", () => {
    render(
      <PaymentMethodCard
        {...props}
        paymentMethod={{ hasPaymentMethod: false, provider: "stripe" }}
      />
    );

    expect(screen.getByText("Bank Account")).toBeInTheDocument();
    expect(screen.getByText("Backup Card")).toBeInTheDocument();
  });
});
