"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { Button } from "@components/FormElements";
import { TableColumn, Table } from "@components/Table";
import { usePaymentsList } from "@hooks/usePaymentsList";
import { formatCurrency, formatDate } from "@utils/index";
import { PAYMENT_STATUS_BADGE_MAP } from "@utils/statusMaps";
import {
  PaymentRecordType,
  PaymentListItem,
} from "@interfaces/payment.interface";

interface PaymentHistoryTabProps {
  cuid: string;
  uid: string;
}

const TYPE_LABEL: Record<string, string> = {
  [PaymentRecordType.RENT]: "Rent",
  [PaymentRecordType.MAINTENANCE]: "Maintenance",
  [PaymentRecordType.LATE_FEE]: "Late Fee",
  [PaymentRecordType.SECURITY_DEPOSIT]: "Deposit",
  [PaymentRecordType.DEPOSIT_REFUND]: "Refund",
  [PaymentRecordType.FACILITY_TOPUP]: "Service Charge Top-up",
};

export const PaymentHistoryTab: React.FC<PaymentHistoryTabProps> = ({
  cuid,
  uid,
}) => {
  const {
    payments,
    stats,
    isLoading,
    pagination,
    statusFilter,
    filterOptions,
    handleFilterChange,
  } = usePaymentsList(cuid, { tenantUid: uid });

  const paymentColumns: TableColumn<PaymentListItem>[] = [
    {
      title: "Type",
      dataIndex: "paymentType",
      render: (type: PaymentRecordType) => (
        <StatusBadge
          status={
            type === PaymentRecordType.MAINTENANCE ? "warning" : "inactive"
          }
        >
          {TYPE_LABEL[type] || type || "Rent"}
        </StatusBadge>
      ),
    },
    {
      title: "Amount",
      dataIndex: "baseAmount",
      render: (amount: number) => (
        <span className="payment-amount">{formatCurrency(amount)}</span>
      ),
    },
    {
      title: "Due Date",
      dataIndex: "dueDate",
      key: "dueDateCol",
      render: (date: string) =>
        date ? formatDate(date, { displayFormat: "shortMonth" }) : "-",
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (status: string) => {
        const badge = PAYMENT_STATUS_BADGE_MAP[status] ?? {
          status: "inactive" as const,
          label: status,
        };
        return <StatusBadge status={badge.status}>{badge.label}</StatusBadge>;
      },
    },
  ];

  const paymentMetrics = [
    {
      label: "Total Collected",
      value: formatCurrency(stats?.collected ?? 0),
    },
    {
      label: "Expected Revenue",
      value: formatCurrency(stats?.expectedRevenue ?? 0),
    },
    {
      label: "Pending",
      value: formatCurrency(stats?.pending ?? 0),
    },
    {
      label: "Overdue",
      value: formatCurrency(stats?.overdue ?? 0),
    },
  ];

  if (isLoading) {
    return <Loading description="Loading payment history..." size="regular" />;
  }

  return (
    <div className="user-detail-tab">
      <h3 className="detail-section-title">Payment Summary</h3>
      <div className="metrics-grid">
        {paymentMetrics.map((metric, index) => (
          <div key={index} className="metric-card">
            <span className="metric-value">{metric.value}</span>
            <span className="metric-label">{metric.label}</span>
          </div>
        ))}
      </div>

      <h3 className="detail-section-title">Payment History</h3>

      {filterOptions.length > 0 && (
        <div className="table-filter-row">
          {filterOptions.map((opt) => (
            <Button
              key={opt.value}
              label={opt.label}
              className={`btn-sm ${statusFilter === opt.value ? "btn-primary" : "btn-default"}`}
              onClick={() => handleFilterChange(opt.value)}
            />
          ))}
        </div>
      )}

      {payments.length > 0 ? (
        <Table
          columns={paymentColumns}
          dataSource={payments}
          rowKey="pytuid"
          pagination={pagination}
          tableVariant="default"
        />
      ) : (
        <div className="detail-empty-state">
          <Icon name="bx-dollar" />
          <p>No payment history available</p>
        </div>
      )}
    </div>
  );
};

PaymentHistoryTab.displayName = "PaymentHistoryTab";
