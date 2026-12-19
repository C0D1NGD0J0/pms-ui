import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
// The DatePicker is a custom div-based picker; replace it with a button that picks a date
jest.mock("@components/FormElements", () => {
  const actual = jest.requireActual("@components/FormElements");
  return {
    ...actual,
    DatePicker: ({ id, name, onChange }: any) => (
      <button
        type="button"
        data-testid={id}
        onClick={() => onChange("2026-04-27", name)}
      >
        pick date
      </button>
    ),
  };
});

import { SendPaymentProofModal } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/components/SendPaymentProofModal";

const defaultProps = {
  isOpen: true,
  amountInCents: 150000,
  currencySymbol: "$",
  isSubmitting: false,
  onClose: jest.fn(),
  onSubmit: jest.fn(),
  onError: jest.fn(),
};

describe("SendPaymentProofModal", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows the full charge amount, read-only", () => {
    render(<SendPaymentProofModal {...defaultProps} />);

    const amount = screen.getByLabelText(/Amount paid/) as HTMLInputElement;
    expect(amount.value).toBe("1500");
    expect(amount).toHaveAttribute("readonly");
  });

  it("does not submit without the receipt and the payment details", () => {
    render(<SendPaymentProofModal {...defaultProps} />);

    fireEvent.click(screen.getByText("Send proof"));

    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Please attach your receipt.")).toBeInTheDocument();
  });

  it("asks for the receipt only after a submit attempt, until one is attached", () => {
    render(<SendPaymentProofModal {...defaultProps} />);
    expect(screen.queryByText("Please attach your receipt.")).toBeNull();

    fireEvent.click(screen.getByText("Send proof"));
    expect(screen.getByText("Please attach your receipt.")).toBeInTheDocument();

    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: {
        files: [new File(["%PDF"], "receipt.pdf", { type: "application/pdf" })],
      },
    });
    expect(screen.queryByText("Please attach your receipt.")).toBeNull();
  });

  it("sends the details and the receipt once everything is filled in", () => {
    render(<SendPaymentProofModal {...defaultProps} />);
    const receipt = new File(["%PDF"], "receipt.pdf", {
      type: "application/pdf",
    });

    // The modal renders in a portal, outside the render container
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [receipt] },
    });
    fireEvent.change(screen.getByLabelText(/Bank \(sent from\)/), {
      target: { value: "RBC" },
    });
    fireEvent.change(screen.getByLabelText(/Sender's name/), {
      target: { value: "Ada Obi" },
    });
    fireEvent.change(screen.getByLabelText(/Transfer reference/), {
      target: { value: "TRF-88213" },
    });
    fireEvent.click(screen.getByTestId("paidAt"));
    fireEvent.click(screen.getByText("Send proof"));

    expect(defaultProps.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 1500,
        bankName: "RBC",
        senderName: "Ada Obi",
        reference: "TRF-88213",
      }),
      receipt
    );
  });
});
