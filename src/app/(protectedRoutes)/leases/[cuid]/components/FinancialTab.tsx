import React from "react";
import { formatCurrency } from "@src/utils";
import { InfoGrid } from "@components/InfoGrid";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { TableColumn, Table } from "@components/Table";
import { ExpandableCard } from "@components/ExpandableCard";
import type { PaymentListItem } from "@interfaces/payment.interface";
import { LeaseFinancialSummary } from "@src/interfaces/lease.interface";

interface FinancialTabProps {
  financialSummary: LeaseFinancialSummary;
  leasePayments?: PaymentListItem[];
}

function getDaySuffix(day: number): string {
  if (day >= 11 && day <= 13) return "th";
  switch (day % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}

function getFirstPaymentStatus(
  payments: PaymentListItem[],
  firstPaymentDate?: string
) {
  if (!firstPaymentDate) return null;

  const moveIn = new Date(firstPaymentDate);
  const moveInMonth = moveIn.getMonth();
  const moveInYear = moveIn.getFullYear();

  const match = payments.find(
    (p) =>
      p.period?.month === moveInMonth + 1 &&
      p.period?.year === moveInYear &&
      (p.paymentType === "rent" || p.paymentType === "security_deposit")
  );

  if (!match) {
    return new Date() > moveIn ? "overdue" : "pending";
  }

  return match.status === "paid"
    ? "paid"
    : match.status === "overdue"
      ? "overdue"
      : "pending";
}

function getCurrentMonthPaymentStatus(
  payments: PaymentListItem[],
  firstPaymentDate?: string
) {
  const now = new Date();
  let targetMonth = now.getMonth() + 1;
  let targetYear = now.getFullYear();

  // If current month is the move-in month (already shown in first payment banner),
  // look at the next month instead
  if (firstPaymentDate) {
    const moveIn = new Date(firstPaymentDate);
    if (
      moveIn.getMonth() === now.getMonth() &&
      moveIn.getFullYear() === now.getFullYear()
    ) {
      targetMonth = targetMonth === 12 ? 1 : targetMonth + 1;
      targetYear = targetMonth === 1 ? targetYear + 1 : targetYear;
    }
  }

  const match = payments.find(
    (p) =>
      p.period?.month === targetMonth &&
      p.period?.year === targetYear &&
      p.paymentType === "rent"
  );

  if (!match) return null;
  return match.status === "paid"
    ? "paid"
    : match.status === "overdue"
      ? "overdue"
      : "pending";
}

function PaymentStatusBadge({
  status,
}: {
  status: "paid" | "pending" | "overdue";
}) {
  const map = {
    paid: { badge: "completed" as const, label: "Paid" },
    pending: { badge: "warning" as const, label: "Pending" },
    overdue: { badge: "error" as const, label: "Overdue" },
  };
  const { badge, label } = map[status];
  return <StatusBadge status={badge}>{label}</StatusBadge>;
}

export const FinancialTab: React.FC<FinancialTabProps> = ({
  financialSummary,
  leasePayments = [],
}) => {
  const currencyCode = financialSummary.currency || "USD";

  const lateFeeDisplay =
    financialSummary.lateFeeType === "fixed"
      ? `${formatCurrency(financialSummary.lateFeeAmount || 0, currencyCode)} after ${
          financialSummary.lateFeeDays || 0
        } days`
      : `${financialSummary.lateFeeAmount || 0}% after ${
          financialSummary.lateFeeDays || 0
        } days`;

  const nextPaymentDisplay = financialSummary.nextPaymentDate
    ? new Date(financialSummary.nextPaymentDate).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "N/A";

  const lastPaymentDisplay = financialSummary.lastPaymentDate
    ? new Date(financialSummary.lastPaymentDate).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "No payments yet";

  const rentDetails = [
    {
      label: "Security Deposit",
      value: formatCurrency(financialSummary.securityDepositRaw, currencyCode),
    },
    {
      label: "Rent Due Date",
      value: `${financialSummary.rentDueDay}${getDaySuffix(
        financialSummary.rentDueDay
      )} of each month`,
    },
    {
      label: "Grace Period",
      value: `${financialSummary.lateFeeDays || 0} Days`,
    },
    { label: "Late Fee", value: lateFeeDisplay },
    {
      label: "Payment Method",
      value: financialSummary.acceptedPaymentMethod || "N/A",
    },
    { label: "Next Payment Due", value: nextPaymentDisplay },
    { label: "Last Payment", value: lastPaymentDisplay },
    {
      label: "Total Expected",
      value: formatCurrency(financialSummary.totalExpected, currencyCode),
    },
    {
      label: "Total Paid",
      value: formatCurrency(financialSummary.totalPaid, currencyCode),
    },
    {
      label: "Total Owed",
      value: formatCurrency(financialSummary.totalOwed, currencyCode),
    },
  ];

  const moveInDate = financialSummary.firstPaymentDate
    ? new Date(financialSummary.firstPaymentDate)
    : null;
  const moveInPassed = moveInDate ? moveInDate < new Date() : false;
  const isProRated =
    financialSummary.proRatedDays !== undefined &&
    !financialSummary.isFirstMonthFullMonth;

  const firstPaymentStatus = isProRated
    ? getFirstPaymentStatus(leasePayments, financialSummary.firstPaymentDate)
    : null;
  const currentMonthStatus = getCurrentMonthPaymentStatus(
    leasePayments,
    isProRated ? financialSummary.firstPaymentDate : undefined
  );

  const showFirstPaymentBanner = isProRated;
  const showUpcomingRent =
    moveInPassed && (!isProRated || firstPaymentStatus === "paid");

  const firstPaymentDateDisplay = moveInDate
    ? moveInDate.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "Move-in date";

  const hasManagementFee = (financialSummary.managementFeeRaw ?? 0) > 0;
  const hasPetFee = (financialSummary.petFeeRaw ?? 0) > 0;
  const hasPetDeposit = (financialSummary.petDepositRaw ?? 0) > 0;

  const recentPaymentColumns: TableColumn<PaymentListItem>[] = [
    {
      title: "Date",
      dataIndex: "dueDate",
      key: "date",
      render: (_: unknown, payment: PaymentListItem) => (
        <div className="table-secondary-text">
          {payment.paidAt
            ? formatDate(payment.paidAt, { displayFormat: "shortMonth" })
            : formatDate(payment.dueDate, { displayFormat: "shortMonth" })}
        </div>
      ),
    },
    {
      title: "Type",
      dataIndex: "paymentType",
      key: "type",
      render: (_: unknown, payment: PaymentListItem) => (
        <div className="table-primary-text">
          {payment.paymentType
            .replace(/_/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase())}
        </div>
      ),
    },
    {
      title: "Amount",
      dataIndex: "baseAmount",
      key: "amount",
      render: (_: unknown, payment: PaymentListItem) => (
        <div className="table-primary-text">
          {formatCurrency(payment.baseAmount, payment.currency)}
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (_: unknown, payment: PaymentListItem) => (
        <StatusBadge
          status={
            payment.status === "paid"
              ? "completed"
              : payment.status === "overdue"
                ? "error"
                : "warning"
          }
        >
          {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
        </StatusBadge>
      ),
    },
  ];

  // Find paid date for first payment
  const firstPaidPayment = leasePayments.find((p) => {
    if (!financialSummary.firstPaymentDate) return false;
    const moveIn = new Date(financialSummary.firstPaymentDate);
    return (
      p.status === "paid" &&
      p.period?.month === moveIn.getMonth() + 1 &&
      p.period?.year === moveIn.getFullYear()
    );
  });

  return (
    <div>
      {/* ── First Payment ─────────────────────────────────────── */}
      {showFirstPaymentBanner && firstPaymentStatus === "paid" && (
        <div className="first-payment-banner first-payment-banner--compact">
          <div className="first-payment-banner__header">
            <h3 className="section-title">Move-In Payment</h3>
            <PaymentStatusBadge status="paid" />
          </div>
          <InfoGrid
            items={[
              {
                label: "Amount",
                value: (
                  <strong>
                    {financialSummary.firstPaymentAmountFormatted}
                  </strong>
                ),
                highlight: true,
              },
              {
                label: "Move-In Date",
                value: firstPaymentDateDisplay,
              },
              ...(firstPaidPayment?.paidAt
                ? [
                    {
                      label: "Paid On",
                      value: formatDate(firstPaidPayment.paidAt, {
                        displayFormat: "shortMonth",
                      }),
                    },
                  ]
                : []),
            ]}
          />
        </div>
      )}

      {showFirstPaymentBanner && firstPaymentStatus !== "paid" && (
        <div className="first-payment-banner">
          <div className="first-payment-banner__header">
            <h3 className="section-title">First Payment Due at Move-In</h3>
            {firstPaymentStatus && (
              <PaymentStatusBadge status={firstPaymentStatus} />
            )}
          </div>
          <InfoGrid
            items={[
              {
                label: "Expected Move-In Date",
                value: firstPaymentDateDisplay,
              },
              {
                label: `Pro-rated Rent (${financialSummary.firstPaymentMonth}: ${financialSummary.proRatedDays} of ${financialSummary.proRatedDaysInMonth} days)`,
                value: financialSummary.proRatedFirstMonthFormatted,
                highlight: true,
              },
              ...(hasManagementFee
                ? [
                    {
                      label: "Management Fee (pro-rated)",
                      value: formatCurrency(
                        financialSummary.proRatedManagementFeeAmount ?? 0,
                        currencyCode
                      ),
                    },
                  ]
                : []),
              ...(hasPetFee
                ? [
                    {
                      label: "Pet Fee",
                      value: formatCurrency(
                        financialSummary.petFeeRaw!,
                        currencyCode
                      ),
                    },
                  ]
                : []),
              ...(hasPetDeposit
                ? [
                    {
                      label: "Pet Deposit",
                      value: formatCurrency(
                        financialSummary.petDepositRaw!,
                        currencyCode
                      ),
                    },
                  ]
                : []),
              {
                label: "Security Deposit",
                value: formatCurrency(
                  financialSummary.securityDepositRaw,
                  currencyCode
                ),
              },
              {
                label: "Total Due at Move-In",
                value: (
                  <strong>
                    {financialSummary.firstPaymentAmountFormatted}
                  </strong>
                ),
                highlight: true,
              },
            ]}
          />
        </div>
      )}

      {/* ── Upcoming Rent ─────────────────────────────────────── */}
      {showUpcomingRent && (
        <div className="first-payment-banner">
          <div className="first-payment-banner__header">
            <h3 className="section-title">
              {currentMonthStatus === "paid"
                ? "Current Month Rent"
                : "Upcoming Rent"}
            </h3>
            {currentMonthStatus && (
              <PaymentStatusBadge status={currentMonthStatus} />
            )}
          </div>
          <InfoGrid
            items={[
              { label: "Next Payment Due", value: nextPaymentDisplay },
              {
                label: "Amount Due",
                value: (
                  <strong>
                    {formatCurrency(
                      financialSummary.rentAmountRaw,
                      currencyCode
                    )}
                  </strong>
                ),
                highlight: true,
              },
            ]}
          />
        </div>
      )}

      {/* ── Rent Details ─────────────────────────────────────── */}
      <h3 className="section-title">Rent Details</h3>
      <ExpandableCard collapsedHeight={180}>
        <InfoGrid
          items={[
            {
              label: "Base Rent",
              value: formatCurrency(financialSummary.baseRentRaw, currencyCode),
              highlight: true,
            },
            ...(hasManagementFee
              ? [
                  {
                    label: "Management Fee",
                    value: formatCurrency(
                      financialSummary.managementFeeRaw!,
                      currencyCode
                    ),
                  },
                ]
              : []),
            ...(hasPetFee
              ? [
                  {
                    label: "Pet Fee",
                    value: formatCurrency(
                      financialSummary.petFeeRaw!,
                      currencyCode
                    ),
                  },
                ]
              : []),
            ...(hasManagementFee || hasPetFee
              ? [
                  {
                    label: "Total Monthly Rent",
                    value: (
                      <strong>
                        {formatCurrency(
                          financialSummary.rentAmountRaw,
                          currencyCode
                        )}
                      </strong>
                    ),
                    highlight: true,
                  },
                ]
              : []),
            ...rentDetails,
          ]}
        />
      </ExpandableCard>

      {/* ── Recent Payments ───────────────────────────────────── */}
      <h3 className="section-title">Recent Payments</h3>
      {leasePayments.length === 0 ? (
        <EmptyState
          icon={{ name: "bx-credit-card", variant: "boxicon" }}
          title="No payments yet"
          description="No payment history available yet."
        />
      ) : (
        <Table
          columns={recentPaymentColumns}
          dataSource={leasePayments}
          rowKey="pytuid"
          pagination={{ pageSize: 5 }}
          tableVariant="alt-2"
        />
      )}
    </div>
  );
};
