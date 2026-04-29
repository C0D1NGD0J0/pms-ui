import Link from "next/link";
import React, { useMemo } from "react";
import { Tooltip, Select } from "antd";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency } from "@utils/currencyMapper";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PageHeader } from "@components/PageElements/Header";
import {
  isPaymentActionable,
  isPaymentRetryable,
  MAX_PAYMENT_RETRIES,
} from "@utils/paymentWindowUtils";
import {
  PaymentRecordStatus,
  PaymentRecordType,
} from "@interfaces/payment.interface";
import type { PaymentListItem, PaymentStats } from "@interfaces/payment.interface";

import { PayConfirmModal } from "../components/PayConfirmModal";
import { PaymentMethodCard } from "../components/PaymentMethodCard";

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "overdue", label: "Overdue" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const STATUS_BADGE_MAP: Record<
  string,
  {
    status: "active" | "inactive" | "warning" | "completed" | "error";
    label: string;
  }
> = {
  pending: { status: "warning", label: "Pending" },
  paid: { status: "completed", label: "Paid" },
  overdue: { status: "error", label: "Overdue" },
  failed: { status: "error", label: "Failed" },
  cancelled: { status: "inactive", label: "Cancelled" },
  refunded: { status: "active", label: "Refunded" },
};

const formatType = (type: string) =>
  type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

interface PaymentMethodData {
  hasPaymentMethod: boolean;
  bankName?: string;
  last4?: string;
  accountType?: string;
  type?: string;
}

interface TenantPaymentsViewProps {
  cuid: string;
  uid: string;
  isLoading: boolean;
  payments: PaymentListItem[];
  stats: PaymentStats | null;
  statusFilter: string;
  handleStatusFilter: (v: string) => void;
  payingPytuid: string | null;
  handlePay: (pytuid: string) => void;
  isFormerTenant: boolean;
  onlinePaymentsEnabled: boolean;
  // confirm modal
  confirmPayment: PaymentListItem | null;
  setConfirmPayment: (p: PaymentListItem | null) => void;
  handleConfirmPay: () => void;
  // payment method
  paymentMethod: PaymentMethodData | null;
  isLoadingMethod: boolean;
  handleUpdateMethod: () => void;
  handleRemoveMethod: () => void;
  isUpdatingMethod: boolean;
  pmName?: string;
  gracePeriodDays: number;
}

export function TenantPaymentsView({
  cuid,
  uid,
  isLoading,
  payments,
  stats,
  statusFilter,
  handleStatusFilter,
  payingPytuid,
  handlePay,
  isFormerTenant,
  onlinePaymentsEnabled,
  confirmPayment,
  setConfirmPayment,
  handleConfirmPay,
  paymentMethod,
  isLoadingMethod,
  handleUpdateMethod,
  handleRemoveMethod,
  isUpdatingMethod,
  pmName,
  gracePeriodDays,
}: TenantPaymentsViewProps) {
  const currency = stats?.currency ?? "USD";

  const columns: TableColumn<PaymentListItem>[] = useMemo(
    () => [
      {
        title: "Type",
        dataIndex: "paymentType",
        render: (value: string) => formatType(value),
      },
      {
        title: "Amount",
        dataIndex: "baseAmount",
        render: (value: number) => formatCurrency(value, currency),
      },
      {
        title: "Due Date",
        dataIndex: "dueDate",
        render: (value: string) =>
          value ? formatDate(value, { displayFormat: "numeric" }) : "—",
      },
      {
        title: "Status",
        dataIndex: "status",
        render: (value: string, record: PaymentListItem) => {
          const { status, label } = STATUS_BADGE_MAP[value] ?? {
            status: "inactive" as const,
            label: value,
          };
          const badge = <StatusBadge status={status}>{label}</StatusBadge>;
          if (value === PaymentRecordStatus.FAILED && record.failure?.reason) {
            return <Tooltip title={record.failure.reason}>{badge}</Tooltip>;
          }
          return badge;
        },
      },
      {
        title: "Paid",
        dataIndex: "paidAt",
        render: (value: string | undefined) =>
          value ? formatDate(value, { displayFormat: "numeric" }) : "—",
      },
      {
        title: "Period",
        dataIndex: "period",
        render: (value: { month: number; year: number } | undefined) =>
          value ? `${value.month}/${value.year}` : "—",
      },
      {
        title: "",
        dataIndex: "pytuid",
        render: (_: string, record: PaymentListItem) => {
          const canPay =
            !isFormerTenant &&
            record.paymentType !== PaymentRecordType.LATE_FEE &&
            isPaymentActionable(record, gracePeriodDays);

          const canRetry =
            !isFormerTenant && isPaymentRetryable(record);

          const isMaxedOut =
            !isFormerTenant &&
            record.status === PaymentRecordStatus.FAILED &&
            (record.failure?.retryCount ?? 0) >= MAX_PAYMENT_RETRIES;

          const detailLink = (
            <Link
              href={`/tenants/${cuid}/${uid}/payments/${record.pytuid}`}
              className="btn btn-sm btn-outline"
            >
              Details
            </Link>
          );

          if (!canPay && !canRetry && !isMaxedOut) {
            if (record.receipt?.url && record.status === PaymentRecordStatus.PAID) {
              return (
                <div className="table-actions">
                  <a
                    href={record.receipt.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm btn-outline"
                  >
                    View Invoice
                  </a>
                  {detailLink}
                </div>
              );
            }
            return detailLink;
          }

          if (isMaxedOut) {
            return (
              <div className="table-actions">
                <Tooltip title="Maximum retry attempts reached — please contact your property manager">
                  <span>
                    <Button
                      label="Max retries reached"
                      className="btn btn-sm btn-danger"
                      type="button"
                      disabled
                    />
                  </span>
                </Tooltip>
                {detailLink}
              </div>
            );
          }

          const isRetry = canRetry && !canPay;
          const isProcessing = payingPytuid === record.pytuid;

          return (
            <div className="table-actions">
              <Tooltip
                title={
                  !onlinePaymentsEnabled
                    ? "Online payments have been disabled by your property manager"
                    : ""
                }
              >
                <span>
                  <Button
                    label={
                      isProcessing
                        ? "Processing..."
                        : isRetry
                          ? "Retry"
                          : "Pay"
                    }
                    className={`btn btn-sm ${isRetry ? "btn-warning" : "btn-primary"}`}
                    type="button"
                    onClick={() => handlePay(record.pytuid)}
                    disabled={!onlinePaymentsEnabled || isProcessing}
                    loading={isProcessing}
                  />
                </span>
              </Tooltip>
              {detailLink}
            </div>
          );
        },
      },
    ],
    [cuid, uid, isFormerTenant, onlinePaymentsEnabled, payingPytuid, handlePay, currency, gracePeriodDays]
  );

  if (isLoading) {
    return <Loading description="Loading payment history..." size="regular" />;
  }

  const filters = (
    <Select
      placeholder="All Statuses"
      className="sr-filter-select"
      options={STATUS_OPTIONS}
      value={statusFilter || undefined}
      onChange={(v) => handleStatusFilter(v ?? "")}
      allowClear
    />
  );

  return (
    <div className="page tenant-portal-payments">
      <PageHeader
        title="My Payments"
        subtitle="Your payment history and upcoming charges"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <CardGrid>
          <Card
            label="Total Paid"
            value={formatCurrency(stats?.collected ?? 0, currency)}
            color="success"
            icon={<i className="bx bx-dollar-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="Pending"
            value={formatCurrency(stats?.pending ?? 0, currency)}
            color="warning"
            icon={<i className="bx bx-time-five" />}
            trend={{ value: "Awaiting payment", direction: "neutral" }}
          />
          <Card
            label="Overdue"
            value={formatCurrency(stats?.overdue ?? 0, currency)}
            color="danger"
            icon={<i className="bx bx-error-circle" />}
            trend={{ value: "Past due", direction: "neutral" }}
          />
        </CardGrid>

        <PaymentMethodCard
          paymentMethod={paymentMethod}
          isLoading={isLoadingMethod}
          onUpdate={handleUpdateMethod}
          onRemove={handleRemoveMethod}
          isUpdating={isUpdatingMethod}
          onlinePaymentsEnabled={onlinePaymentsEnabled}
        />

        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table<PaymentListItem>
              columns={columns}
              dataSource={payments}
              loading={isLoading}
              rowKey="pytuid"
              withHeader
              headerTitle="Payment History"
              showRowNumbers
              customFilters={filters}
              emptyText="No payment records found"
              pagination={{
                pageSize: 10,
                showSizeChanger: false,
                showTotal: (total) =>
                  `${total} payment${total !== 1 ? "s" : ""}`,
              }}
            />
          </Panel>
        </PanelsWrapper>
      </div>

      <PayConfirmModal
        payment={confirmPayment}
        paymentMethod={paymentMethod}
        currency={currency}
        isOpen={!!confirmPayment}
        onClose={() => setConfirmPayment(null)}
        onConfirm={handleConfirmPay}
        isProcessing={!!payingPytuid}
        pmName={pmName}
      />
    </div>
  );
}
