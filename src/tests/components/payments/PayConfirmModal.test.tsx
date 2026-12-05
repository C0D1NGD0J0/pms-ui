import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { PayConfirmModal } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/components/PayConfirmModal";
import {
  type PaymentListItem,
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentMethod,
} from "@interfaces/payment.interface";

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt, ...props }: any) => <img alt={alt ?? ""} {...props} />,
}));

const basePayment: PaymentListItem = {
  pytuid: "PYT001",
  tenant: { fullName: "Alice Tenant", email: "alice@test.com" },
  property: "123 Main St",
  amount: 160000,
  baseAmount: 155000,
  processingFee: 5000,
  status: PaymentRecordStatus.PENDING,
  paymentType: PaymentRecordType.RENT,
  paymentMethod: PaymentMethod.ONLINE,
  dueDate: "2026-05-01",
  period: { month: 5, year: 2026 },
  currency: "USD",
};

const bankMethodLinked = {
  hasPaymentMethod: true,
  bankName: "td",
  last4: "6789",
  accountType: "checking",
  type: "us_bank_account" as const,
};

const noPaymentMethod = { hasPaymentMethod: false };

const defaultProps = {
  payment: basePayment,
  paymentMethod: bankMethodLinked,
  currency: "USD",
  isOpen: true,
  onClose: jest.fn(),
  onConfirm: jest.fn(),
  onPayWithCard: jest.fn(),
  isProcessing: false,
  isRedirecting: false,
  pmName: "Acme Properties",
};

describe("PayConfirmModal", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("when bank account is linked", () => {
    it("renders Confirm Payment and Pay with Card buttons", () => {
      render(<PayConfirmModal {...defaultProps} />);

      expect(
        screen.getByRole("button", { name: /Confirm Payment/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Pay with Card/i })
      ).toBeInTheDocument();
    });

    it("shows Confirm Payment as primary and Pay with Card as a subtle fallback link", () => {
      render(<PayConfirmModal {...defaultProps} />);

      const confirmBtn = screen.getByRole("button", {
        name: /Confirm Payment/i,
      });
      expect(confirmBtn.className).toMatch(/btn-primary/);

      // Card option is a plain text link, not a styled btn-secondary
      const cardFallback = document.body.querySelector(".pcm__card-fallback");
      expect(cardFallback).toBeInTheDocument();
    });

    it("shows the linked bank account", () => {
      render(<PayConfirmModal {...defaultProps} />);
      expect(screen.getByText(/Td ···· 6789/i)).toBeInTheDocument();
    });

    it("shows ACH authorization disclosure", () => {
      render(<PayConfirmModal {...defaultProps} />);
      const disclosure = document.body.querySelector(".pcm__disclosure");
      expect(disclosure?.textContent).toMatch(/Acme Properties.*to debit/i);
    });

    it("calls onConfirm when Confirm Payment is clicked", () => {
      const onConfirm = jest.fn();
      render(<PayConfirmModal {...defaultProps} onConfirm={onConfirm} />);

      fireEvent.click(screen.getByRole("button", { name: /Confirm Payment/i }));
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it("calls onPayWithCard when Pay with Card is clicked", () => {
      const onPayWithCard = jest.fn();
      render(
        <PayConfirmModal {...defaultProps} onPayWithCard={onPayWithCard} />
      );

      fireEvent.click(screen.getByRole("button", { name: /Pay with Card/i }));
      expect(onPayWithCard).toHaveBeenCalledTimes(1);
    });

    it("calls onClose when Cancel is clicked", () => {
      const onClose = jest.fn();
      render(<PayConfirmModal {...defaultProps} onClose={onClose} />);

      fireEvent.click(screen.getByRole("button", { name: /Cancel/i }));
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("when no bank account is linked", () => {
    const noMethodProps = { ...defaultProps, paymentMethod: noPaymentMethod };

    it("shows Pay with Card as the only payment action (no Confirm Payment)", () => {
      render(<PayConfirmModal {...noMethodProps} />);

      expect(
        screen.queryByRole("button", { name: /Confirm Payment/i })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Pay with Card/i })
      ).toBeInTheDocument();
    });

    it("renders Pay with Card as primary button when no bank account", () => {
      render(<PayConfirmModal {...noMethodProps} />);

      const cardBtn = screen.getByRole("button", { name: /Pay with Card/i });
      expect(cardBtn.className).toMatch(/btn-primary/);
    });

    it("shows card payment method section and card redirect disclosure", () => {
      render(<PayConfirmModal {...noMethodProps} />);

      // Method section shows the "pay by card" state
      expect(document.body.textContent).toMatch(/Pay by card/i);
      // Disclosure explains the card redirect flow
      const disclosure = document.body.querySelector(".pcm__disclosure");
      expect(disclosure?.textContent).toMatch(
        /redirected to complete your payment securely via card/i
      );
    });

    it("calls onPayWithCard when Pay with Card is clicked without a bank account", () => {
      const onPayWithCard = jest.fn();
      render(
        <PayConfirmModal {...noMethodProps} onPayWithCard={onPayWithCard} />
      );

      fireEvent.click(screen.getByRole("button", { name: /Pay with Card/i }));
      expect(onPayWithCard).toHaveBeenCalledTimes(1);
    });
  });

  describe("loading and disabled states", () => {
    it("shows Processing... label and disables Confirm Payment when isProcessing", () => {
      render(<PayConfirmModal {...defaultProps} isProcessing />);

      // Confirm button and cancel button both enter loading state; confirm btn has btn-primary class
      // Button component shows loadingText ("Processing..." by default) in .btn-text-loading span
      const loadingSpans = document.body.querySelectorAll(".btn-text-loading");
      const texts = Array.from(loadingSpans).map((el) => el.textContent ?? "");
      expect(texts.some((t) => /Processing\.\.\./i.test(t))).toBe(true);

      // The confirm button itself is disabled
      const primaryBtns = document.body.querySelectorAll(
        ".btn-primary.btn-loading"
      );
      expect(primaryBtns.length).toBeGreaterThan(0);
    });

    it("disables Pay with Card fallback when isProcessing", () => {
      render(<PayConfirmModal {...defaultProps} isProcessing />);

      const cardFallback = document.body.querySelector(
        ".pcm__card-fallback"
      ) as HTMLButtonElement | null;
      expect(cardFallback).toBeDisabled();
    });

    it("disables the card fallback button when isRedirecting", () => {
      render(<PayConfirmModal {...defaultProps} isRedirecting />);

      const cardFallback = document.body.querySelector(
        ".pcm__card-fallback"
      ) as HTMLButtonElement | null;
      expect(cardFallback).toBeDisabled();
    });

    it("disables Confirm Payment when isRedirecting", () => {
      render(<PayConfirmModal {...defaultProps} isRedirecting />);

      const confirmBtn = screen.getByRole("button", {
        name: /Confirm Payment/i,
      });
      expect(confirmBtn).toBeDisabled();
    });
  });

  describe("retry flow (FAILED status)", () => {
    const failedPayment = {
      ...basePayment,
      status: PaymentRecordStatus.FAILED,
    };

    it("shows Retry Payment button instead of Confirm Payment", () => {
      render(<PayConfirmModal {...defaultProps} payment={failedPayment} />);

      expect(
        screen.getByRole("button", { name: /Retry Payment/i })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Confirm Payment/i })
      ).not.toBeInTheDocument();
    });

    it("shows retry modal title heading", () => {
      render(<PayConfirmModal {...defaultProps} payment={failedPayment} />);

      expect(
        screen.getByRole("heading", { name: "Retry Payment" })
      ).toBeInTheDocument();
    });

    it("shows re-attempt disclosure for retry", () => {
      render(<PayConfirmModal {...defaultProps} payment={failedPayment} />);

      expect(
        screen.getByText(/re-attempting a previously failed charge/i)
      ).toBeInTheDocument();
    });
  });

  describe("payment summary", () => {
    it("renders payment type label", () => {
      render(<PayConfirmModal {...defaultProps} />);
      expect(screen.getByText("Rent")).toBeInTheDocument();
    });

    it("renders line items when provided", () => {
      const withLineItems = {
        ...basePayment,
        lineItems: [
          { description: "Monthly Rent", amountInCents: 150000 },
          { description: "Late Fee", amountInCents: 5000 },
        ],
      };
      render(<PayConfirmModal {...defaultProps} payment={withLineItems} />);

      expect(screen.getByText("Monthly Rent")).toBeInTheDocument();
      expect(screen.getByText("Late Fee")).toBeInTheDocument();
      expect(screen.queryByText("Amount")).not.toBeInTheDocument();
    });

    it("shows Total due hero when no line items", () => {
      render(
        <PayConfirmModal
          {...defaultProps}
          payment={{ ...basePayment, lineItems: [] }}
        />
      );

      expect(screen.getByText("Total due")).toBeInTheDocument();
    });

    it("never shows processing fee (tenant pays face value only)", () => {
      render(<PayConfirmModal {...defaultProps} />);
      expect(screen.queryByText("Processing fee")).not.toBeInTheDocument();
    });
  });

  describe("modal visibility", () => {
    it("renders nothing when payment is null", () => {
      const { container } = render(
        <PayConfirmModal {...defaultProps} payment={null} />
      );
      expect(container.firstChild).toBeNull();
    });
  });

  describe("Paystack", () => {
    const paystackCard = {
      hasPaymentMethod: true,
      provider: "paystack" as const,
      card: { hasCard: true, brand: "visa", last4: "4081" },
    };

    it("charges the saved card, not a bank account", () => {
      render(
        <PayConfirmModal {...defaultProps} paymentMethod={paystackCard} />
      );

      expect(screen.getByText("Visa ···· 4081")).toBeInTheDocument();
      expect(screen.getByText("Saved card")).toBeInTheDocument();
      expect(screen.queryByText(/linked bank account/)).not.toBeInTheDocument();
      expect(
        screen.getByText(/charge the amount above to your saved card/)
      ).toBeInTheDocument();
    });

    it("says the card will be saved when paying by card for the first time", () => {
      render(
        <PayConfirmModal
          {...defaultProps}
          paymentMethod={{
            hasPaymentMethod: false,
            provider: "paystack",
            card: { hasCard: false },
          }}
        />
      );

      expect(screen.getByText("Secure card checkout")).toBeInTheDocument();
      expect(
        screen.getByText(/card will be saved for automatic rent payments/)
      ).toBeInTheDocument();
      expect(screen.queryByText(/Stripe/)).not.toBeInTheDocument();
    });
  });
});
