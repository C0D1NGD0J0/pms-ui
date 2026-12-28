import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { IUnifiedPermissions } from "@interfaces/permission.interface";
import { PaymentDetailView } from "@app/(protectedRoutes)/payments/[cuid]/[pytuid]/view";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentRecord,
} from "@interfaces/payment.interface";

// Mock next/image
// Plan includes every feature, so nothing is gated here
jest.mock("@hooks/contexts/EntitlementsContext", () => ({
  useEntitlements: () => ({ hasFeature: () => true }),
}));
jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt, ...props }: any) => <img alt={alt ?? ""} {...props} />,
}));

// Minimal permission mock
const makePermission = (
  overrides: Partial<IUnifiedPermissions> = {}
): IUnifiedPermissions =>
  ({
    canViewPayments: jest.fn(() => true),
    canUpdatePayment: jest.fn(() => false),
    ...overrides,
  }) as unknown as IUnifiedPermissions;

const basePayment: PaymentRecord = {
  pytuid: "PYT001",
  cuid: "CUID001",
  luid: "LUID001",
  tenant: {
    uid: "UID001",
    fullName: "Jane Doe",
    email: "jane@test.com",
    phoneNumber: "555-1234",
  },
  property: { pid: "PID001", name: "Test Prop", address: "123 Main St" },
  paymentType: PaymentRecordType.RENT,
  baseAmount: 155000,
  processingFee: 4500,
  currency: "USD",
  status: PaymentRecordStatus.PENDING,
  invoiceNumber: "INV-202604-ABC123",
  dueDate: "2026-04-30",
  createdAt: "2026-04-01T00:00:00.000Z",
  updatedAt: "2026-04-01T00:00:00.000Z",
};

const defaultProps = {
  cuid: "CUID001",
  payment: basePayment,
  isLoading: false,
  permission: makePermission(),
  isCancelling: false,
  isRefunding: false,
  showCancelConfirm: false,
  showRefundForm: false,
  refundAmount: "",
  refundReason: "",
  breadcrumbItems: [],
  canCancel: false,
  canRefund: false,
  canDownloadReceipt: false,
  totalAmount: 159500,
  handleBack: jest.fn(),
  handleCancelPayment: jest.fn(),
  handleRefundPayment: jest.fn(),
  handleDownloadReceipt: jest.fn(),
  setShowCancelConfirm: jest.fn(),
  setShowRefundForm: jest.fn(),
  setRefundAmount: jest.fn(),
  setRefundReason: jest.fn(),
  canPayVendor: false,
  isPayVendorLocked: false,
  handleOpenPayVendor: jest.fn(),
  isPayingVendor: false,
  showPayVendorModal: false,
  setShowPayVendorModal: jest.fn(),
  handlePayVendor: jest.fn(),
  canReleaseDeposit: false,
  isReleasingDeposit: false,
  showReleaseForm: false,
  setShowReleaseForm: jest.fn(),
  releaseReason: "",
  setReleaseReason: jest.fn(),
  isManualRelease: false,
  setIsManualRelease: jest.fn(),
  handleReleaseDeposit: jest.fn(),
  canReview: false,
  isReviewing: false,
  showReviewForm: false,
  setShowReviewForm: jest.fn(),
  reviewNotes: "",
  setReviewNotes: jest.fn(),
  handleReviewPayment: jest.fn(),
  cancelReason: "",
  setCancelReason: jest.fn(),
  isVoidingManualPayment: false,
  alreadyRefundedAmount: 0,
  refundableAmount: 155000,
  isPartiallyRefunded: false,
  vendorReversalRequired: false,
  handleConfirmVendorReversal: jest.fn(),
  handleCancelVendorReversal: jest.fn(),
  resetRefundForm: jest.fn(),
};

describe("PaymentDetailView — Amount Breakdown", () => {
  it("renders line items when present", () => {
    const lineItems = [
      { description: "Monthly Rent", amountInCents: 150000 },
      { description: "Pet Fee", amountInCents: 5000 },
    ];
    const payment = { ...basePayment, lineItems };

    render(<PaymentDetailView {...defaultProps} payment={payment} />);

    expect(screen.getByText("Monthly Rent")).toBeInTheDocument();
    expect(screen.getByText("Pet Fee")).toBeInTheDocument();
    // Should NOT show "Base Amount" fallback
    expect(screen.queryByText("Base Amount")).not.toBeInTheDocument();
  });

  it("falls back to Base Amount when lineItems is empty", () => {
    const payment = { ...basePayment, lineItems: [] };

    render(<PaymentDetailView {...defaultProps} payment={payment} />);

    expect(screen.getByText("Base Amount")).toBeInTheDocument();
  });

  it("falls back to Base Amount when lineItems is undefined", () => {
    render(<PaymentDetailView {...defaultProps} />);

    expect(screen.getByText("Base Amount")).toBeInTheDocument();
  });

  it("shows Total row when line items are present", () => {
    const lineItems = [{ description: "Monthly Rent", amountInCents: 150000 }];
    const payment = { ...basePayment, lineItems, processingFee: 4500 };

    render(<PaymentDetailView {...defaultProps} payment={payment} />);

    expect(screen.getByText("Total")).toBeInTheDocument();
  });

  it("always shows total row", () => {
    render(<PaymentDetailView {...defaultProps} />);

    expect(screen.getByText("Total")).toBeInTheDocument();
  });

  it("renders multiple line items including deposits and late fees", () => {
    const lineItems = [
      { description: "Monthly Rent", amountInCents: 150000 },
      { description: "Pet Fee", amountInCents: 5000 },
      { description: "Security Deposit", amountInCents: 150000 },
      { description: "Pet Deposit", amountInCents: 25000 },
      { description: "Late Fee (10 days late)", amountInCents: 7500 },
    ];
    const payment = { ...basePayment, lineItems };

    render(<PaymentDetailView {...defaultProps} payment={payment} />);

    expect(screen.getByText("Monthly Rent")).toBeInTheDocument();
    expect(screen.getByText("Pet Fee")).toBeInTheDocument();
    expect(screen.getByText("Security Deposit")).toBeInTheDocument();
    expect(screen.getByText("Pet Deposit")).toBeInTheDocument();
    expect(screen.getByText("Late Fee (10 days late)")).toBeInTheDocument();
  });
});

describe("PaymentDetailView — refunds", () => {
  const paidPayment: PaymentRecord = {
    ...basePayment,
    status: PaymentRecordStatus.PAID,
    gatewayChargeId: "ch_1",
    refund: { amount: 50000, refundedAt: "2026-05-01T00:00:00.000Z" },
  };

  it("shows a 'Partially refunded' badge for a PAID payment with refunds", () => {
    render(
      <PaymentDetailView
        {...defaultProps}
        payment={paidPayment}
        isPartiallyRefunded
        alreadyRefundedAmount={50000}
        refundableAmount={105000}
      />
    );

    expect(screen.getByText("Partially refunded")).toBeInTheDocument();
  });

  it("reads the refund section from the refund subdocument", () => {
    render(<PaymentDetailView {...defaultProps} payment={paidPayment} />);

    // Section header + timeline entry both come from refund.refundedAt
    expect(screen.getAllByText("Refund Processed")).toHaveLength(2);
    expect(screen.getByText("$500.00")).toBeInTheDocument();
  });

  it("shows the already-refunded and remaining amounts in the refund form", () => {
    render(
      <PaymentDetailView
        {...defaultProps}
        payment={paidPayment}
        showRefundForm
        alreadyRefundedAmount={50000}
        refundableAmount={105000}
      />
    );

    expect(screen.getByText(/Already refunded:/)).toHaveTextContent(
      "Already refunded: $500.00 of $1,550.00"
    );
    expect(
      screen.getByPlaceholderText(/refund the remaining \$1,050\.00/)
    ).toBeInTheDocument();
  });

  it("asks to confirm the vendor payout reversal when required", () => {
    const handleConfirmVendorReversal = jest.fn();
    render(
      <PaymentDetailView
        {...defaultProps}
        payment={paidPayment}
        showRefundForm
        vendorReversalRequired
        handleConfirmVendorReversal={handleConfirmVendorReversal}
      />
    );

    expect(
      screen.getByText(/vendor has already been paid/i)
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /reverse vendor payout & refund/i })
    );
    expect(handleConfirmVendorReversal).toHaveBeenCalled();
  });
});

describe("PaymentDetailView — void manual payment", () => {
  const manualPaid: PaymentRecord = {
    ...basePayment,
    status: PaymentRecordStatus.PAID,
    isManualEntry: true,
  };

  it("labels the action 'Void Payment' for manual PAID entries", () => {
    render(
      <PaymentDetailView
        {...defaultProps}
        payment={manualPaid}
        canCancel
        isVoidingManualPayment
      />
    );

    expect(
      screen.getByRole("button", { name: /void payment/i })
    ).toBeInTheDocument();
  });

  it("requires a reason before voiding", () => {
    const handleCancelPayment = jest.fn();
    const { rerender } = render(
      <PaymentDetailView
        {...defaultProps}
        payment={manualPaid}
        canCancel
        isVoidingManualPayment
        showCancelConfirm
        handleCancelPayment={handleCancelPayment}
      />
    );

    const voidButton = screen.getByRole("button", { name: /void payment/i });
    expect(voidButton).toBeDisabled();

    rerender(
      <PaymentDetailView
        {...defaultProps}
        payment={manualPaid}
        canCancel
        isVoidingManualPayment
        showCancelConfirm
        cancelReason="Cheque bounced"
        handleCancelPayment={handleCancelPayment}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /void payment/i }));
    expect(handleCancelPayment).toHaveBeenCalled();
  });
});

describe("PaymentDetailView — Vendor payout status", () => {
  const renderWithPayout = (status: string) =>
    render(
      <PaymentDetailView
        {...defaultProps}
        payment={{
          ...basePayment,
          paymentType: PaymentRecordType.MAINTENANCE,
          maintenanceRequestUid: "MR001",
          vendorPayout: { status } as PaymentRecord["vendorPayout"],
        }}
      />
    );

  it.each([
    ["pending", "Awaiting Payout"],
    ["processing", "Payout Processing"],
    ["paid", "Paid"],
  ])("labels a %s payout as %s", (status, label) => {
    renderWithPayout(status);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});

describe("PaymentDetailView — Pay vendor without vendor management", () => {
  it("shows a locked Pay vendor button that runs the upgrade handler", () => {
    const handleOpenPayVendor = jest.fn();
    render(
      <PaymentDetailView
        {...defaultProps}
        canPayVendor
        isPayVendorLocked
        handleOpenPayVendor={handleOpenPayVendor}
        payment={{
          ...basePayment,
          paymentType: PaymentRecordType.MAINTENANCE,
          status: PaymentRecordStatus.PAID,
          maintenanceRequestUid: "MR001",
          vendorPayout: { status: "pending" } as PaymentRecord["vendorPayout"],
        }}
      />
    );

    const button = screen.getByRole("button", { name: /pay vendor/i });
    expect(button.querySelector(".bx-lock-alt")).toBeInTheDocument();
    fireEvent.click(button);
    expect(handleOpenPayVendor).toHaveBeenCalled();
  });
});

describe("PaymentDetailView — tenant proof of payment", () => {
  const proofPayment: PaymentRecord = {
    ...basePayment,
    managerReviewRequired: true,
    receipt: {
      url: "https://signed.example/r.pdf",
      filename: "receipt.pdf",
    } as any,
    tenantProof: {
      paidAt: "2026-04-27",
      bankName: "RBC",
      senderName: "Jane Doe",
      reference: "TRF-88213",
      submittedAt: "2026-04-28T10:00:00.000Z",
    },
  };
  const proofProps = {
    ...defaultProps,
    payment: proofPayment,
    canReview: true,
    isTenantProofReview: true,
  };

  it("shows the tenant's payment details and a proof review prompt", () => {
    render(<PaymentDetailView {...proofProps} />);

    expect(screen.getByText("Tenant's proof of payment")).toBeInTheDocument();
    expect(screen.getByText("RBC")).toBeInTheDocument();
    expect(screen.getByText("TRF-88213")).toBeInTheDocument();
    expect(
      screen.getByText(/sent proof\. Check it against your bank records/)
    ).toBeInTheDocument();
    expect(screen.getByText("Review proof")).toBeInTheDocument();
  });

  it("offers approve and reject, with reject needing a reason", () => {
    const handleReviewPayment = jest.fn();
    const { rerender } = render(
      <PaymentDetailView
        {...proofProps}
        showReviewForm
        handleReviewPayment={handleReviewPayment}
      />
    );

    fireEvent.click(screen.getByText("Approve payment"));
    expect(handleReviewPayment).toHaveBeenCalledWith("approve");
    expect(screen.getByText("Reject proof").closest("button")).toBeDisabled();

    rerender(
      <PaymentDetailView
        {...proofProps}
        showReviewForm
        reviewNotes="Not on our statement"
        handleReviewPayment={handleReviewPayment}
      />
    );
    fireEvent.click(screen.getByText("Reject proof"));
    expect(handleReviewPayment).toHaveBeenCalledWith("reject");
  });

  it("keeps the staff-entry review unchanged (confirm only, no reject)", () => {
    render(
      <PaymentDetailView
        {...defaultProps}
        payment={{
          ...basePayment,
          status: PaymentRecordStatus.PAID,
          managerReviewRequired: true,
        }}
        canReview
        showReviewForm
      />
    );

    expect(screen.getByText("Confirm Payment")).toBeInTheDocument();
    expect(screen.queryByText("Reject proof")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Tenant's proof of payment")
    ).not.toBeInTheDocument();
  });
});
