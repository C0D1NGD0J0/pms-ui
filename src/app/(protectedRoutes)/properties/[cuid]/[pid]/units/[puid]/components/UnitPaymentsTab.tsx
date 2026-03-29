"use client";
import React from "react";
import { Table } from "@components/Table";
import { formatCurrency } from "@utils/index";
import { Skeleton } from "@components/Skeleton";
import { useQuery } from "@tanstack/react-query";
import { paymentService } from "@services/index";
import { IUnit } from "@interfaces/unit.interface";

interface UnitPaymentsTabProps {
  unit: IUnit;
  cuid: string;
}

const paymentStatusBadge = (status: string) => {
  switch (status?.toLowerCase()) {
    case "completed":
    case "succeeded":
      return "success";
    case "failed":
    case "refunded":
      return "danger";
    case "pending":
      return "warning";
    default:
      return "default";
  }
};

const formatDate = (date: string | Date | undefined) => {
  if (!date) return "N/A";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export function UnitPaymentsTab({ unit, cuid }: UnitPaymentsTabProps) {
  const activeLease =
    unit.currentLease && typeof unit.currentLease === "object"
      ? (unit.currentLease as any)
      : null;
  const leaseId = activeLease?._id || activeLease?.id;

  const { data: paymentsData, isLoading } = useQuery({
    enabled: !!cuid && !!leaseId,
    queryKey: [`/payments/${cuid}/lease/${leaseId}`],
    queryFn: async () => {
      // listPayments has no leaseId server-side filter; fetch a large page and
      // filter client-side. 200 covers all practical per-property volumes.
      const response = await paymentService.listPayments(cuid, {
        limit: 200,
        page: 1,
      });
      return response;
    },
  });

  const allPayments: any[] =
    (paymentsData as any)?.data?.items || (paymentsData as any)?.items || [];
  const payments = allPayments.filter(
    (p: any) => p.lease === leaseId || p.leaseId === leaseId
  );

  if (!leaseId) {
    return (
      <div className="empty-state">
        <div className="empty-state__icon">
          <i className="bx bx-dollar-circle"></i>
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
      title: "Date",
      dataIndex: "createdAt",
      key: "date",
      render: (_: unknown, r: any) => (
        <div className="table-secondary-text">
          {formatDate(r.createdAt || r.paidAt)}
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
      dataIndex: "amount",
      key: "amount",
      render: (_: unknown, r: any) => (
        <div className="table-primary-text">
          {formatCurrency(r.amount || 0, r.currency || "USD")}
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (_: unknown, r: any) => (
        <span className={`badge ${paymentStatusBadge(r.status)}`}>
          {r.status?.toUpperCase()}
        </span>
      ),
    },
    {
      title: "Method",
      dataIndex: "paymentMethod",
      key: "method",
      render: (_: unknown, r: any) => (
        <div className="table-secondary-text">
          {r.paymentMethod || r.gateway || "—"}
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
            <i className="bx bx-credit-card"></i>
          </div>
          <p className="empty-state__description">No payments found for this unit.</p>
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
