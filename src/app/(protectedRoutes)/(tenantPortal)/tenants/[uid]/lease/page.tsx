"use client";

import Link from "next/link";
import { Select } from "antd";
import { useAuth } from "@store/auth.store";
import { leaseService } from "@services/lease";
import { StatusBadge } from "@components/Badge";
import { useQuery } from "@tanstack/react-query";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import React, { useState, useMemo, use } from "react";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PageHeader } from "@components/PageElements/Header";
import {
  LeaseStatusEnum,
  LeaseListItem,
  LeaseTypeEnum,
} from "@interfaces/lease.interface";

// ── Types ─────────────────────────────────────────────────────────────────────

interface TenantLeasePageProps {
  params: Promise<{ uid: string }>;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: LeaseStatusEnum.ACTIVE, label: "Active" },
  { value: LeaseStatusEnum.PENDING_SIGNATURE, label: "Pending Signature" },
  { value: LeaseStatusEnum.EXPIRED, label: "Expired" },
  { value: LeaseStatusEnum.TERMINATED, label: "Terminated" },
  { value: LeaseStatusEnum.CANCELLED, label: "Cancelled" },
  { value: LeaseStatusEnum.DRAFT, label: "Draft" },
];

const STATUS_BADGE_MAP: Record<
  LeaseStatusEnum,
  {
    status:
      | "active"
      | "inactive"
      | "warning"
      | "in-progress"
      | "completed"
      | "error";
    label: string;
  }
> = {
  [LeaseStatusEnum.ACTIVE]: { status: "active", label: "Active" },
  [LeaseStatusEnum.PENDING_SIGNATURE]: {
    status: "warning",
    label: "Pending Signature",
  },
  [LeaseStatusEnum.DRAFT]: { status: "inactive", label: "Draft" },
  [LeaseStatusEnum.DRAFT_RENEWAL]: {
    status: "in-progress",
    label: "Draft Renewal",
  },
  [LeaseStatusEnum.EXPIRED]: { status: "completed", label: "Expired" },
  [LeaseStatusEnum.TERMINATED]: { status: "error", label: "Terminated" },
  [LeaseStatusEnum.CANCELLED]: { status: "error", label: "Cancelled" },
};

const formatCurrency = (cents: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    (cents || 0) / 100
  );

const formatLeaseType = (type: LeaseTypeEnum) =>
  type === LeaseTypeEnum.MONTH_TO_MONTH ? "Month-to-Month" : "Fixed Term";

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TenantLeasePage({ params }: TenantLeasePageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const [statusFilter, setStatusFilter] = useState("");

  const { data, isLoading } = useQuery({
    enabled: !!cuid && !!uid,
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, { tenantId: uid }),
    queryFn: () => leaseService.getFilteredLeases(cuid, { tenantId: uid }),
  });

  const leases: LeaseListItem[] = data?.items ?? [];

  const activeLease = leases.find((l) => l.status === LeaseStatusEnum.ACTIVE);

  const filteredLeases = useMemo(() => {
    if (!statusFilter) return leases;
    return leases.filter((l) => l.status === statusFilter);
  }, [leases, statusFilter]);

  const stats = {
    active: leases.filter((l) => l.status === LeaseStatusEnum.ACTIVE).length,
    history: leases.filter((l) => l.status !== LeaseStatusEnum.ACTIVE).length,
  };

  const hasActiveFilter = !!statusFilter;

  const columns: TableColumn<LeaseListItem>[] = [
    {
      title: "Lease #",
      dataIndex: "leaseNumber",
      render: (value: string) => (
        <span className="sr-ref-chip">{value}</span>
      ),
    },
    {
      title: "Property",
      dataIndex: "propertyAddress",
      render: (value: string, record: LeaseListItem) => (
        <span>
          {value}
          {record.unitNumber ? (
            <span className="unit-label"> · Unit {record.unitNumber}</span>
          ) : null}
        </span>
      ),
    },
    {
      title: "Type",
      dataIndex: "type",
      render: (value: LeaseTypeEnum) => formatLeaseType(value),
    },
    {
      title: "Monthly Rent",
      dataIndex: "monthlyRent",
      render: (value: number, record: LeaseListItem) =>
        formatCurrency(value, record.currency),
    },
    {
      title: "Start",
      dataIndex: "startDate",
      render: (value: string) => formatDate(value, { displayFormat: "short" }),
    },
    {
      title: "End",
      dataIndex: "endDate",
      render: (value: string) => formatDate(value, { displayFormat: "short" }),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (value: LeaseStatusEnum) => {
        const badge = STATUS_BADGE_MAP[value] ?? {
          status: "inactive" as const,
          label: value,
        };
        return (
          <StatusBadge status={badge.status}>{badge.label}</StatusBadge>
        );
      },
    },
    {
      title: "Actions",
      dataIndex: "luid",
      render: (luid: string) => (
        <div className="action-icons">
          <Link
            href={`/tenants/${uid}/lease/${luid}`}
            className="action-icon view-icon"
            title="View lease"
          >
            <i className="bx bx-show" />
          </Link>
        </div>
      ),
    },
  ];

  const filters = (
    <>
      <Select
        placeholder="All Statuses"
        options={STATUS_OPTIONS}
        value={statusFilter || undefined}
        onChange={(v) => setStatusFilter(v ?? "")}
        allowClear
        style={{ minWidth: 180 }}
      />
      {hasActiveFilter && (
        <button
          className="sr-filters-clear"
          onClick={() => setStatusFilter("")}
          type="button"
        >
          Clear filters
        </button>
      )}
    </>
  );

  return (
    <div className="page tenant-portal-lease">
      <PageHeader
        title="My Leases"
        subtitle="Your active lease and lease history"
        withBreadcrumb={false}
      />

      <div className="page-content">
        {/* Stats */}
        <CardGrid>
          <Card
            label="Active Lease"
            value={stats.active}
            icon={<i className="bx bx-file" />}
            color={stats.active > 0 ? "success" : undefined}
          />
          {activeLease && (
            <Card
              label="Monthly Rent"
              value={formatCurrency(
                activeLease.monthlyRent,
                activeLease.currency
              )}
              icon={<i className="bx bx-money" />}
            />
          )}
          {activeLease && (
            <Card
              label="Lease Ends"
              value={formatDate(activeLease.endDate, {
                displayFormat: "short",
              })}
              icon={<i className="bx bx-calendar" />}
            />
          )}
          <Card
            label="Previous Leases"
            value={stats.history}
            icon={<i className="bx bx-archive" />}
            color={stats.history > 0 ? undefined : undefined}
          />
        </CardGrid>

        {/* Lease table */}
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table<LeaseListItem>
                columns={columns}
                dataSource={filteredLeases}
                loading={isLoading}
                rowKey="luid"
                withHeader
                headerTitle="All Leases"
                showRowNumbers
                customFilters={filters}
                emptyText={
                  hasActiveFilter
                    ? "No leases match the selected filter"
                    : "No leases found for your account"
                }
                pagination={{
                  pageSize: 10,
                  showSizeChanger: false,
                  showTotal: (total) =>
                    `${total} lease${total !== 1 ? "s" : ""}`,
                }}
              />
            </Panel>
          </PanelsWrapper>
        </div>
      </div>
    </div>
  );
}
