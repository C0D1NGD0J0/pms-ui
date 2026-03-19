import React from "react";
import { Loading } from "@components/Loading";
import { formatCurrency } from "@utils/currencyMapper";
import { PaymentRecord, PaymentTable } from "@components/Property";

interface PaymentHistoryTabProps {
  payments?: any[];
  isLoading?: boolean;
}

export function PaymentHistoryTab({
  payments,
  isLoading,
}: PaymentHistoryTabProps) {
  const handleRecordPayment = () => {
    // Record new payment logic
  };

  if (isLoading) {
    return <Loading description="Loading payment history..." />;
  }

  if (!payments || payments.length === 0) {
    return (
      <div
        style={{
          padding: "2rem",
          textAlign: "center",
          color: "var(--text-muted)",
        }}
      >
        <i
          className="bx bx-credit-card"
          style={{ fontSize: "3rem", marginBottom: "1rem", display: "block" }}
        ></i>
        <p>No payment history available for this property.</p>
        <p style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}>
          Payments will appear here once tenants have active leases.
        </p>
      </div>
    );
  }

  // Transform payment data to match PaymentTable format
  const formattedPayments: PaymentRecord[] = payments.map((payment: any) => ({
    id: payment._id || payment.id,
    date: new Date(payment.dueDate).toLocaleDateString(),
    amount: formatCurrency(payment.amount || 0, payment.currency || "USD"),
    type: payment.paymentType || "Rent",
    method: payment.paymentMethod || "N/A",
    status: payment.status || "Unknown",
    lateFees: payment.lateFees
      ? formatCurrency(payment.lateFees, payment.currency || "USD")
      : formatCurrency(0, payment.currency || "USD"),
  }));

  return (
    <PaymentTable
      viewType="landlord"
      data={formattedPayments}
      onRecordPayment={handleRecordPayment}
    />
  );
}
