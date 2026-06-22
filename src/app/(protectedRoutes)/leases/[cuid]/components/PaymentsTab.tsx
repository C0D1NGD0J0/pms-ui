import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { formatCurrency } from "@src/utils";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { TableColumn, Table } from "@components/Table";
import type { PaymentListItem } from "@interfaces/payment.interface";

interface PaymentsTabProps {
  cuid: string;
  leasePayments?: PaymentListItem[];
}

export const PaymentsTab: React.FC<PaymentsTabProps> = ({
  cuid,
  leasePayments = [],
}) => {
  const t = useTranslations("leases");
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
    {
      title: "Actions",
      dataIndex: "pytuid",
      key: "actions",
      render: (_: unknown, payment: PaymentListItem) => (
        <Link
          href={`/payments/${cuid}/${payment.pytuid}`}
          className="action-icon view-icon"
          title="View payment"
        >
          <Icon name="bx-show" />
        </Link>
      ),
    },
  ];

  return (
    <>
      <h3 className="section-title">{t("detail.recentPayments")}</h3>
      {leasePayments.length === 0 ? (
        <EmptyState
          icon={{ name: "bx-credit-card", variant: "boxicon" }}
          title={t("detail.noPayments")}
          description={t("detail.noPaymentHistory")}
        />
      ) : (
        <Table
          rowKey="pytuid"
          tableVariant="alt-2"
          dataSource={leasePayments}
          pagination={{ pageSize: 5 }}
          columns={recentPaymentColumns}
        />
      )}
    </>
  );
};
