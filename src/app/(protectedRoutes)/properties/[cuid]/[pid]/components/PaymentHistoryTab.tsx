import React from "react";
import { Loading } from "@components/Loading";
import { EmptyState } from "@components/EmptyState";
import { formatCurrency } from "@utils/currencyMapper";
import { PaymentRecord, PaymentTable } from "@components/Property";

import { usePropertyData } from "../../hooks";

interface PaymentHistoryTabProps {
  pid: string;
}

export function PaymentHistoryTab({ pid }: PaymentHistoryTabProps) {
  const { data, isFetching } = usePropertyData(pid, ["payments"]);

  const payments = data?.paymentHistory;

  if (isFetching && !payments?.length) {
    return <Loading size="bar" />;
  }

  if (!payments || payments.length === 0) {
    return (
      <EmptyState
        type="info"
        title="No Payment History"
        description="Payments will appear here once tenants have active leases."
      />
    );
  }

  const formattedPayments: PaymentRecord[] = payments.map((payment: any) => ({
    id: payment._id ?? payment.id,
    date: new Date(payment.dueDate).toLocaleDateString(),
    amount: formatCurrency(payment.baseAmount ?? 0, payment.currency ?? "USD"),
    type: payment.paymentType ?? "Rent",
    method: payment.paymentMethod ?? "N/A",
    status: payment.status ?? "Unknown",
    lateFees: payment.lateFees
      ? formatCurrency(payment.lateFees, payment.currency ?? "USD")
      : formatCurrency(0, payment.currency ?? "USD"),
  }));

  return (
    <PaymentTable
      viewType="landlord"
      data={formattedPayments}
      onRecordPayment={() => {}}
    />
  );
}
