import React from "react";
import { formatCurrency } from "@src/utils";
import { LeaseFinancialSummary } from "@src/interfaces/lease.interface";

interface Payment {
  date: string;
  method: string;
  amount: string;
  status: string;
}

interface FinancialTabProps {
  financialSummary: LeaseFinancialSummary;
  paymentHistory?: Payment[];
}

export const FinancialTab: React.FC<FinancialTabProps> = ({
  financialSummary,
  paymentHistory = [],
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

  const moveInDate = financialSummary.firstPaymentDate
    ? new Date(financialSummary.firstPaymentDate)
    : null;
  const moveInPassed = moveInDate ? moveInDate < new Date() : false;
  const hasFirstPaymentBeenMade = (financialSummary.totalPaid ?? 0) > 0;
  const isProRated =
    financialSummary.proRatedDays !== undefined &&
    !financialSummary.isFirstMonthFullMonth;

  const showFirstPaymentBanner = isProRated && !hasFirstPaymentBeenMade;
  const showUpcomingRent = moveInPassed && (hasFirstPaymentBeenMade || !isProRated);

  const firstPaymentDateDisplay = moveInDate
    ? moveInDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : "Move-in date";

  const hasManagementFee = (financialSummary.managementFeeRaw ?? 0) > 0;
  const hasPetFee = (financialSummary.petFeeRaw ?? 0) > 0;
  const hasPetDeposit = (financialSummary.petDepositRaw ?? 0) > 0;

  return (
    <div>
      {/* ── First Payment / Upcoming Rent ─────────────────────── */}
      {showFirstPaymentBanner && (
        <div className="first-payment-banner">
          <h3 className="section-title">First Payment Due at Move-In</h3>
          <div className="info-row first-payment-banner__date">
            <div className="info-label">Expected Move-In Date:</div>
            <div className="info-value">{firstPaymentDateDisplay}</div>
          </div>
          <div className="info-grid">
            <div className="info-row">
              <div className="info-label">
                Pro-rated Rent ({financialSummary.firstPaymentMonth}:{" "}
                {financialSummary.proRatedDays} of{" "}
                {financialSummary.proRatedDaysInMonth} days):
              </div>
              <div className="info-value highlight-value">
                {financialSummary.proRatedFirstMonthFormatted}
              </div>
            </div>
            {hasManagementFee && (
              <div className="info-row">
                <div className="info-label">Management Fee (pro-rated):</div>
                <div className="info-value">
                  {formatCurrency(financialSummary.proRatedManagementFeeAmount ?? 0, currencyCode)}
                </div>
              </div>
            )}
            {hasPetFee && (
              <div className="info-row">
                <div className="info-label">Pet Fee:</div>
                <div className="info-value">
                  {formatCurrency(financialSummary.petFeeRaw!, currencyCode)}
                </div>
              </div>
            )}
            {hasPetDeposit && (
              <div className="info-row">
                <div className="info-label">Pet Deposit:</div>
                <div className="info-value">
                  {formatCurrency(financialSummary.petDepositRaw!, currencyCode)}
                </div>
              </div>
            )}
            <div className="info-row">
              <div className="info-label">Security Deposit:</div>
              <div className="info-value">
                {formatCurrency(financialSummary.securityDepositRaw, currencyCode)}
              </div>
            </div>
            <div className="info-row first-payment-banner__total">
              <div className="info-label"><strong>Total Due at Move-In:</strong></div>
              <div className="info-value highlight-value">
                <strong>{financialSummary.firstPaymentAmountFormatted}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {showUpcomingRent && (
        <div className="first-payment-banner">
          <h3 className="section-title">Upcoming Rent</h3>
          <div className="info-grid">
            <div className="info-row">
              <div className="info-label">Next Payment Due:</div>
              <div className="info-value">{nextPaymentDisplay}</div>
            </div>
            <div className="info-row first-payment-banner__total">
              <div className="info-label"><strong>Amount Due:</strong></div>
              <div className="info-value highlight-value">
                <strong>{formatCurrency(financialSummary.rentAmountRaw, currencyCode)}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Rent Details ──────────────────────────────────────── */}
      <h3 className="section-title">Rent Details</h3>
      <div className="info-grid">
        <div className="info-row">
          <div className="info-label">Base Rent:</div>
          <div className="info-value highlight-value">
            {formatCurrency(financialSummary.baseRentRaw, currencyCode)}
          </div>
        </div>
        {hasManagementFee && (
          <div className="info-row">
            <div className="info-label">Management Fee:</div>
            <div className="info-value">
              {formatCurrency(financialSummary.managementFeeRaw!, currencyCode)}
            </div>
          </div>
        )}
        {hasPetFee && (
          <div className="info-row">
            <div className="info-label">Pet Fee:</div>
            <div className="info-value">
              {formatCurrency(financialSummary.petFeeRaw!, currencyCode)}
            </div>
          </div>
        )}
        {(hasManagementFee || hasPetFee) && (
          <div className="info-row">
            <div className="info-label"><strong>Total Monthly Rent:</strong></div>
            <div className="info-value highlight-value">
              <strong>{formatCurrency(financialSummary.rentAmountRaw, currencyCode)}</strong>
            </div>
          </div>
        )}
        {rentDetails.map((item, idx) => (
          <div key={idx} className="info-row">
            <div className="info-label">{item.label}:</div>
            <div className="info-value">{item.value}</div>
          </div>
        ))}
      </div>

      {paymentHistory.length > 0 && (
        <>
          <h3 className="section-title">Payment History (Last 6 Months)</h3>
          <div className="payment-history">
            {paymentHistory.map((payment, idx) => (
              <div key={idx} className="payment-row">
                <div className="payment-row__info">
                  <div className="payment-row__icon">
                    <i className="bx bx-check"></i>
                  </div>
                  <div className="payment-row__details">
                    <div className="payment-row__date">{payment.date}</div>
                    <div className="payment-row__method">{payment.method}</div>
                  </div>
                </div>
                <div className="payment-row__amount">{payment.amount}</div>
              </div>
            ))}
          </div>
        </>
      )}
      {paymentHistory.length === 0 && (
        <div className="empty-state">
          <p>No payment history available yet.</p>
        </div>
      )}
    </div>
  );
};
