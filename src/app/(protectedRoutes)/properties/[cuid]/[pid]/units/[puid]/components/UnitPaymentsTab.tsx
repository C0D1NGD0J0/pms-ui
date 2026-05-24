"use client";
import React from "react";
import { Icon } from "@components/Icon";
import { Table } from "@components/Table";
import { formatCurrency } from "@utils/index";
import { Skeleton } from "@components/Skeleton";
import { useQuery } from "@tanstack/react-query";
import { paymentService } from "@services/index";
import { IUnit } from "@interfaces/unit.interface";

interface UnitPaymentsTabProps {
  unit: IUnit;
  cuid: string;
  puid: string;
}

const paymentStatusBadge = (status: string) => {
  switch (status?.toLowerCase()) {
    case "paid":
      return "success";
    case "pending":
      return "warning";
    case "overdue":
      return "warning";
    case "failed":
    case "refunded":
    case "cancelled":
      return "danger";
    default:
      return "default";
  }
};

export function UnitPaymentsTab({ unit, cuid, puid }: UnitPaymentsTabProps) {
  // Guard against stale unit data while a new unit is loading
  const unitIsStale = unit.puid !== puid;
  const activeLease =
    !unitIsStale && unit.currentLease && typeof unit.currentLease === "object"
      ? (unit.currentLease as any)
      : null;

  const luid: string | null = activeLease?.luid ?? null;
  const currency = activeLease?.fees?.currency ?? "USD";

  const { data: paymentsData, isLoading } = useQuery({
    enabled: !!cuid && !!luid,
    queryKey: [`/payments/${cuid}/lease/${puid}`],
    queryFn: async () => {
      const response = await paymentService.listPayments(cuid, {
        limit: 100,
        page: 1,
        luid: luid!,
      });
      return response;
    },
  });

  const payments: any[] =
    (paymentsData as any)?.data?.items || (paymentsData as any)?.items || [];

  if (!luid) {
    return (
      <div className="empty-state">
        <div className="empty-state__icon">
          <Icon name="bx-dollar-circle" />
        </div>
        <p className="empty-state__description">
          No active lease found. Payments are linked to leases.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return <Skeleton type="card" paragraph={{ rows: 4 }} />;
  }

  const columns = [
    {
      title: "Due Date",
      dataIndex: "dueDate",
      key: "dueDate",
      render: (_: unknown, r: any) => (
        <div className="table-secondary-text">
          {r.dueDate
            ? new Date(r.dueDate).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })
            : "—"}
        </div>
      ),
    },
    {
      title: "Type",
      dataIndex: "paymentType",
      key: "type",
      render: (_: unknown, r: any) => (
        <div className="table-primary-text">
          {r.paymentType?.replace(/_/g, " ") || "Rent"}
        </div>
      ),
    },
    {
      title: "Amount",
      dataIndex: "baseAmount",
      key: "amount",
      render: (_: unknown, r: any) => (
        <div className="table-primary-text">
          {formatCurrency(r.baseAmount || 0, currency)}
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (_: unknown, r: any) => (
        <span className={`badge ${paymentStatusBadge(r.status)}`}>
          {r.status?.replace(/_/g, " ").toUpperCase()}
        </span>
      ),
    },
    {
      title: "Method",
      dataIndex: "paymentMethod",
      key: "method",
      render: (_: unknown, r: any) => (
        <div className="table-secondary-text">
          {r.paymentMethod?.replace(/_/g, " ") || "—"}
        </div>
      ),
    },
  ];

  return (
    <div className="user-detail-tab">
      <h4 className="detail-section-title">Payment History</h4>
      {payments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <Icon name="bx-credit-card" />
          </div>
          <p className="empty-state__description">
            No payments found for this unit.
          </p>
        </div>
      ) : (
        <Table
          columns={columns}
          dataSource={payments}
          rowKey="pytuid"
          pagination={false}
          tableVariant="alt-2"
        />
      )}
    </div>
  );
}
