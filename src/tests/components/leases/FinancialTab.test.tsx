import React from "react";
import { render, screen } from "@testing-library/react";
import type { PaymentListItem } from "@interfaces/payment.interface";
import type { LeaseFinancialSummary } from "@interfaces/lease.interface";
import { FinancialTab } from "@app/(protectedRoutes)/leases/[cuid]/components/FinancialTab";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentMethod,
} from "@interfaces/payment.interface";

jest.mock("@utils/dateFormatter", () => ({
  formatDate: jest.fn((date: string) =>
    new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  ),
}));

jest.mock("@src/utils", () => ({
  formatCurrency: jest.fn(
    (amount: number, currency: string) => `${currency} ${amount.toFixed(2)}`
  ),
}));

const baseSummary: LeaseFinancialSummary = {
  rentAmount: "3500.00",
  rentAmountRaw: 3500,
  baseRentRaw: 3500,
  securityDeposit: "900.00",
  securityDepositRaw: 900,
  currency: "USD",
  rentDueDay: 1,
  totalExpected: 10500,
  totalPaid: 0,
  totalOwed: 10500,
  lastPaymentDate: null,
  nextPaymentDate: "2026-06-01",
};

const proRatedSummary: LeaseFinancialSummary = {
  ...baseSummary,
  proRatedDays: 12,
  proRatedDaysInMonth: 30,
  isFirstMonthFullMonth: false,
  firstPaymentAmount: 2480,
  firstPaymentAmountFormatted: "USD 2480.00",
  firstPaymentDate: "2026-04-19",
  firstPaymentMonth: "Apr",
  proRatedFirstMonthAmount: 1400,
  proRatedFirstMonthFormatted: "USD 1400.00",
};

function makePayment(
  overrides: Partial<PaymentListItem> = {}
): PaymentListItem {
  return {
    pytuid: "pyt-001",
    tenant: { fullName: "John Doe" },
    property: "123 Main St",
    amount: 3500,
    baseAmount: 3500,
    processingFee: 0,
    status: PaymentRecordStatus.PAID,
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.ONLINE,
    dueDate: "2026-05-01",
    period: { month: 5, year: 2026 },
    ...overrides,
  };
}

describe("FinancialTab", () => {
  it("shows first payment banner with Pending when move-in is in the future", () => {
    const futureSummary: LeaseFinancialSummary = {
      ...proRatedSummary,
      firstPaymentDate: "2027-06-15",
    };
    render(
      <FinancialTab financialSummary={futureSummary} leasePayments={[]} />
    );
    expect(
      screen.getByText("First Payment Due at Move-In")
    ).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
  });

  it("shows first payment banner with Paid badge when matching payment exists", () => {
    const payment = makePayment({
      period: { month: 4, year: 2026 },
      paidAt: "2026-04-19T10:00:00Z",
      status: PaymentRecordStatus.PAID,
    });
    render(
      <FinancialTab
        financialSummary={proRatedSummary}
        leasePayments={[payment]}
      />
    );
    const paidBadges = screen.getAllByText("Paid");
    expect(paidBadges.length).toBeGreaterThanOrEqual(1);
  });

  it("shows Overdue badge when move-in date passed and no payment", () => {
    const pastSummary: LeaseFinancialSummary = {
      ...proRatedSummary,
      firstPaymentDate: "2025-01-01",
    };
    render(<FinancialTab financialSummary={pastSummary} leasePayments={[]} />);
    const overdueBadges = screen.getAllByText("Overdue");
    expect(overdueBadges.length).toBeGreaterThanOrEqual(1);
  });

  it("hides first payment banner for non-pro-rated leases", () => {
    render(<FinancialTab financialSummary={baseSummary} leasePayments={[]} />);
    expect(
      screen.queryByText("First Payment Due at Move-In")
    ).not.toBeInTheDocument();
  });

  it("shows recent payments when leasePayments provided", () => {
    const payments = [
      makePayment({ pytuid: "p1", status: PaymentRecordStatus.PAID }),
      makePayment({
        pytuid: "p2",
        status: PaymentRecordStatus.PENDING,
        paidAt: undefined,
      }),
    ];
    render(
      <FinancialTab financialSummary={baseSummary} leasePayments={payments} />
    );
    expect(screen.getByText("Recent Payments")).toBeInTheDocument();
  });

  it("shows empty state when no payments", () => {
    render(<FinancialTab financialSummary={baseSummary} leasePayments={[]} />);
    expect(
      screen.getByText("No payment history available yet.")
    ).toBeInTheDocument();
  });
});
