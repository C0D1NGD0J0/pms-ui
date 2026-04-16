"use client";

import React, { use } from "react";
import { Tooltip, Select } from "antd";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency } from "@utils/currencyMapper";
import { PanelsWrapper, Panel } from "@components/Panel";
import { useNotification } from "@hooks/useNotification";
import { PageHeader } from "@components/PageElements/Header";
import type { PaymentListItem } from "@interfaces/payment.interface";
import {
  PaymentRecordStatus,
  PaymentRecordType,
} from "@interfaces/payment.interface";

import { useTenantPayments } from "./hooks";

interface TenantPaymentsPageProps {
  params: Promise<{ uid: string }>;
}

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

export default function TenantPaymentsPage({
  params,
}: TenantPaymentsPageProps) {
  use(params);
  const { client, user } = useAuth();
  const cuid = client?.cuid ?? "";
  const isFormerTenant = user?.client?.isFormerTenant ?? false;
  const onlinePaymentsEnabled = user?.client?.tenantFeatures?.onlinePayments ?? true;
  const { openNotification } = useNotification();

  const {
    payments,
    stats,
    isLoading,
    statusFilter,
    handleStatusFilter,
    payCharge,
    payingPytuid,
  } = useTenantPayments(cuid);

  if (isLoading) {
    return <Loading description="Loading payment history..." size="regular" />;
  }

  const handlePay = async (pytuid: string) => {
    const result = await payCharge(pytuid);
    if (result.success) {
      openNotification("success", "Payment submitted", "Payment submitted for processing.");
    } else if (result.disabled) {
      openNotification(
        "error",
        "Payments disabled",
        "Online payments have been disabled by your property manager. Please contact them to arrange payment."
      );
    } else {
      openNotification("error", "Payment failed", "Failed to process payment. Please try again.");
    }
  };

  const columns: TableColumn<PaymentListItem>[] = [
    {
      title: "Type",
      dataIndex: "paymentType",
      render: (value: string) => formatType(value),
    },
    {
      title: "Amount",
      dataIndex: "baseAmount",
      render: (value: number) => formatCurrency(value),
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
      render: (value: string) => {
        const { status, label } = STATUS_BADGE_MAP[value] ?? {
          status: "inactive" as const,
          label: value,
        };
        return <StatusBadge status={status}>{label}</StatusBadge>;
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
          (record.status === PaymentRecordStatus.PENDING ||
            record.status === PaymentRecordStatus.OVERDUE) &&
          record.paymentType === PaymentRecordType.MAINTENANCE;

        if (!canPay) return null;

        return (
          <Tooltip
            title={
              !onlinePaymentsEnabled
                ? "Online payments have been disabled by your property manager"
                : ""
            }
          >
            <span>
              <Button
                label={payingPytuid === record.pytuid ? "Processing..." : "Pay"}
                className="btn btn-primary btn-sm"
                type="button"
                onClick={() => handlePay(record.pytuid)}
                disabled={!onlinePaymentsEnabled || payingPytuid === record.pytuid}
                loading={payingPytuid === record.pytuid}
              />
            </span>
          </Tooltip>
        );
      },
    },
  ];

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
            value={formatCurrency(stats?.collected ?? 0)}
            color="success"
            icon={<i className="bx bx-dollar-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="Pending"
            value={formatCurrency(stats?.pending ?? 0)}
            color="warning"
            icon={<i className="bx bx-time-five" />}
            trend={{ value: "Awaiting payment", direction: "neutral" }}
          />
          <Card
            label="Overdue"
            value={formatCurrency(stats?.overdue ?? 0)}
            color="danger"
            icon={<i className="bx bx-error-circle" />}
            trend={{ value: "Past due", direction: "neutral" }}
          />
        </CardGrid>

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
    </div>
  );
}
