"use client";
import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { Table } from "@components/Table";
import { leaseService } from "@services/index";
import { Skeleton } from "@components/Skeleton";
import { useQuery } from "@tanstack/react-query";
import { IUnit } from "@interfaces/unit.interface";
import { formatCurrency, formatDate } from "@utils/index";

interface UnitLeaseTabProps {
  unit: IUnit;
  cuid: string;
  puid: string;
}

const leaseStatusBadge = (status: string) => {
  switch (status?.toLowerCase()) {
    case "active":
      return "success";
    case "terminated":
    case "expired":
      return "danger";
    case "draft":
      return "default";
    case "ready_for_signature":
      return "warning";
    default:
      return "info";
  }
};

export function UnitLeaseTab({ unit, cuid, puid }: UnitLeaseTabProps) {
  const { data: leasesData, isLoading } = useQuery({
    enabled: !!cuid && !!puid,
    queryKey: [`/leases/${cuid}/unit/${puid}`],
    queryFn: async () => {
      const response = await leaseService.getFilteredLeases(cuid, {
        filter: { unitPuid: puid },
        pagination: { limit: 20, page: 1 },
      });
      return response;
    },
  });

  const leases: any[] =
    (leasesData as any)?.data?.items || (leasesData as any)?.items || [];

  // Guard against stale unit data: if the unit prop hasn't updated yet for
  // this puid (still showing the previous unit), don't show its currentLease.
  const unitIsStale = unit.puid !== puid;
  const activeLease =
    !unitIsStale && unit.currentLease && typeof unit.currentLease === "object"
      ? (unit.currentLease as any)
      : null;

  if (isLoading) {
    return <Skeleton type="card" paragraph={{ rows: 4 }} />;
  }

  const columns = [
    {
      title: "Lease #",
      dataIndex: "luid",
      key: "luid",
      render: (_: unknown, r: any) => (
        <div className="table-primary-text">{r.leaseNumber || r.luid}</div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      isStatus: true,
    },
    {
      title: "Start Date",
      dataIndex: "startDate",
      key: "startDate",
      render: (value: string) => (
        <div className="table-secondary-text">
          {formatDate(value, { displayFormat: "shortMonth" })}
        </div>
      ),
    },
    {
      title: "End Date",
      dataIndex: "endDate",
      key: "endDate",
      render: (value: string) => (
        <div className="table-secondary-text">
          {formatDate(value, { displayFormat: "shortMonth" })}
        </div>
      ),
    },
    {
      title: "Rent",
      dataIndex: "rentAmount",
      key: "rent",
      render: (_: unknown, r: any) => (
        <div className="table-primary-text">
          {formatCurrency(
            r.rentAmount || 0,
            r.currency ?? unit.fees?.currency ?? "USD"
          )}
        </div>
      ),
    },
    {
      title: "",
      dataIndex: "luid",
      key: "action",
      render: (_: unknown, r: any) =>
        r.luid ? (
          <Link
            href={`/leases/${cuid}/${r.luid}`}
            className="btn btn-outline btn-sm"
          >
            View
          </Link>
        ) : null,
    },
  ];

  return (
    <div className="user-detail-tab">
      {activeLease && (
        <>
          <h4 className="detail-section-title">Active Lease</h4>
          <div className="unit-detail-modal__lease-card">
            <div className="metrics-grid cols-2">
              <div className="metric-card">
                <span className="metric-value">
                  <span
                    className={`badge ${leaseStatusBadge(activeLease.status)}`}
                  >
                    {activeLease.status?.toUpperCase()}
                  </span>
                </span>
                <span className="metric-label">Status</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">
                  {formatCurrency(
                    activeLease.fees?.rentAmount || 0,
                    activeLease.fees?.currency ?? unit.fees?.currency ?? "USD"
                  )}
                </span>
                <span className="metric-label">Monthly Rent</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">
                  {formatDate(activeLease.duration?.startDate, {
                    displayFormat: "shortMonth",
                  })}
                </span>
                <span className="metric-label">Start Date</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">
                  {formatDate(activeLease.duration?.endDate, {
                    displayFormat: "shortMonth",
                  })}
                </span>
                <span className="metric-label">End Date</span>
              </div>
            </div>
            {activeLease.luid && (
              <Link
                href={`/leases/${cuid}/${activeLease.luid}`}
                className="btn btn-primary btn-sm"
              >
                <Icon name="bx-file" /> View Lease Details
              </Link>
            )}
          </div>
        </>
      )}

      <h4 className="detail-section-title">Lease History</h4>
      {leases.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <Icon name="bx-file-blank" />
          </div>
          <p className="empty-state__description">
            No lease history found for this unit.
          </p>
        </div>
      ) : (
        <Table
          columns={columns}
          dataSource={leases}
          rowKey="luid"
          pagination={false}
          tableVariant="alt-2"
        />
      )}
    </div>
  );
}
