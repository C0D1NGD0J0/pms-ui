import React from "react";
import { Loading } from "@components/Loading";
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

  const handleDownloadReceipt = (paymentId: string) => {
    // Download receipt logic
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
    amount: `$${((payment.amount || 0) / 100).toFixed(2)}`,
    type: payment.paymentType || "Rent",
    method: payment.paymentMethod || "N/A",
    status: payment.status || "Unknown",
    lateFees: payment.lateFees
      ? `$${(payment.lateFees / 100).toFixed(2)}`
      : "$0",
  }));

  return (
    <PaymentTable
      viewType="landlord"
      data={formattedPayments}
      onRecordPayment={handleRecordPayment}
      onDownloadReceipt={handleDownloadReceipt}
    />
  );
}
