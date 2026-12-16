import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentRecord,
} from "@interfaces/payment.interface";
import { TenantPaymentDetailView } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/[pytuid]/view";

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt, ...props }: any) => <img alt={alt ?? ""} {...props} />,
}));

const payment: PaymentRecord = {
  pytuid: "PYT001",
  cuid: "CUID001",
  luid: "LUID001",
  tenant: {
    uid: "UID001",
    fullName: "Jane Doe",
    email: "jane@test.com",
    phoneNumber: "",
  },
  property: { pid: "PID001", name: "Test Prop", address: "123 Main St" },
  paymentType: PaymentRecordType.RENT,
  baseAmount: 150000,
  processingFee: 0,
  currency: "USD",
  status: PaymentRecordStatus.PENDING,
  invoiceNumber: "INV-1",
  dueDate: "2026-04-30",
  createdAt: "2026-04-01T00:00:00.000Z",
  updatedAt: "2026-04-01T00:00:00.000Z",
};

const baseProps = {
  payment,
  isLoading: false,
  isPaying: false,
  paymentMethod: null,
  onlinePaymentsEnabled: true,
  totalAmount: 150000,
  canPay: false,
  canRetry: false,
  isMaxedOut: false,
  showConfirm: false,
  setShowConfirm: jest.fn(),
  isRedirecting: false,
  canDownloadReceipt: false,
  isDownloadingReceipt: false,
  handleBack: jest.fn(),
  handleDownloadReceipt: jest.fn(),
  handlePay: jest.fn(),
  handleConfirmPay: jest.fn(),
  handlePayWithCard: jest.fn(),
  canSendProof: false,
  isAwaitingConfirmation: false,
  showProofForm: false,
  setShowProofForm: jest.fn(),
  isSubmittingProof: false,
  handleSubmitProof: jest.fn(),
  handleProofFileError: jest.fn(),
  currencySymbol: "$",
};

describe("TenantPaymentDetailView — paying outside the app", () => {
  it("shows how to pay and lets the tenant send proof", () => {
    const setShowProofForm = jest.fn();
    render(
      <TenantPaymentDetailView
        {...baseProps}
        canSendProof
        paymentInstructions="GTBank 0123456789, ref your unit"
        setShowProofForm={setShowProofForm}
      />
    );

    expect(screen.getByText("How to pay")).toBeInTheDocument();
    expect(
      screen.getByText("GTBank 0123456789, ref your unit")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText("Send proof of payment"));
    expect(setShowProofForm).toHaveBeenCalledWith(true);
  });

  it("shows that the proof is waiting for the property manager, with no send button", () => {
    render(
      <TenantPaymentDetailView
        {...baseProps}
        isAwaitingConfirmation
        paymentInstructions="GTBank 0123456789"
      />
    );

    expect(
      screen.getByText("Proof sent — awaiting confirmation")
    ).toBeInTheDocument();
    expect(screen.queryByText("Send proof of payment")).not.toBeInTheDocument();
    expect(screen.queryByText("How to pay")).not.toBeInTheDocument();
  });

  it("shows why the last proof was not accepted", () => {
    render(
      <TenantPaymentDetailView
        {...baseProps}
        canSendProof
        proofRejectionReason="Reference not on our statement"
      />
    );

    expect(
      screen.getByText("Proof of payment not accepted")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Reference not on our statement/)
    ).toBeInTheDocument();
  });
});

describe("TenantPaymentDetailView — refunds", () => {
  it("shows the refund from the payment's refund details", () => {
    render(
      <TenantPaymentDetailView
        {...baseProps}
        payment={{
          ...payment,
          status: PaymentRecordStatus.PAID,
          refund: {
            amount: 50000,
            refundedAt: "2026-05-01T00:00:00.000Z",
            reason: "Overpaid last month",
          },
        }}
      />
    );

    // The title appears in the refund section and the timeline
    expect(screen.getAllByText("Refund Processed").length).toBeGreaterThan(0);
    expect(screen.getByText("$500.00")).toBeInTheDocument();
    expect(screen.getAllByText("Overpaid last month").length).toBeGreaterThan(
      0
    );
  });

  it("shows no refund section when nothing was refunded", () => {
    render(<TenantPaymentDetailView {...baseProps} />);

    expect(screen.queryByText("Refund Processed")).not.toBeInTheDocument();
  });
});
