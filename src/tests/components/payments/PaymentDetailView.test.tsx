import React from "react";
import { render, screen } from "@testing-library/react";
import { IUnifiedPermissions } from "@interfaces/permission.interface";
import { PaymentDetailView } from "@app/(protectedRoutes)/payments/[cuid]/[pytuid]/view";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentRecord,
} from "@interfaces/payment.interface";

// Mock next/image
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
