"use client";

import Link from "next/link";
import React, { use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { Tooltip, Select, Input } from "antd";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PageHeader } from "@components/PageElements/Header";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import type {
  MaintenanceListItem,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

import { useTenantMaintenanceList } from "./hooks";

// ── Types ─────────────────────────────────────────────────────────────────────

interface TenantServiceRequestsPageProps {
  params: Promise<{ uid: string }>;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "open", label: "Open" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_BADGE_MAP: Record<
  MRStatus,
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
  pending: { status: "inactive", label: "Pending" },
  open: { status: "active", label: "Open" },
  assigned: { status: "warning", label: "Assigned" },
  in_progress: { status: "in-progress", label: "In Progress" },
  completed: { status: "completed", label: "Completed" },
  cancelled: { status: "error", label: "Cancelled" },
};

const formatCategory = (cat: string) =>
  cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TenantServiceRequestsPage({
  params,
}: TenantServiceRequestsPageProps) {
  const { uid } = use(params);
  const router = useRouter();
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";
  const { user } = useCurrentUser();
  const maintenanceEnabled = user?.client?.tenantFeatures?.maintenanceRequests ?? true;

  const {
    requests,
    stats,
    isLoading,
    isLeaseCheckLoading,
    hasActiveLease,
    statusFilter,
    searchQuery,
    handleStatusFilter,
    handleSearch,
  } = useTenantMaintenanceList(cuid, uid);

  const hasActiveFilters = !!statusFilter || !!searchQuery;

  const columns: TableColumn<MaintenanceListItem>[] = [
    {
      title: "Ref #",
      dataIndex: "mruid",
      render: (value: string) => <span className="sr-ref-chip">{value}</span>,
    },
    {
      title: "Title",
      dataIndex: "title",
      render: (value: string) => (
        <span className="sr-title-cell" title={value}>
          {value}
        </span>
      ),
    },
    {
      title: "Category",
      dataIndex: "category",
      render: (value: string) => formatCategory(value),
    },
    {
      title: "Priority",
      dataIndex: "priority",
      render: (value: MRPriority) => (
        <PriorityBadge priority={value}>
          {value.charAt(0).toUpperCase() + value.slice(1)}
        </PriorityBadge>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (value: MRStatus) => {
        const { status, label } = STATUS_BADGE_MAP[value] ?? {
          status: "inactive" as const,
          label: value,
        };
        return <StatusBadge status={status}>{label}</StatusBadge>;
      },
    },
    {
      title: "Submitted",
      dataIndex: "createdAt",
      render: (value: string) =>
        formatDate(value, { displayFormat: "relative" }),
    },
    {
      title: "Actions",
      dataIndex: "mruid",
      render: (_: string, record: MaintenanceListItem) => (
        <div className="action-icons">
          <Link
            href={`/tenants/${uid}/service-requests/${record.mruid}`}
            className="action-icon view-icon"
            title="View request"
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
        className="sr-filter-select"
        options={STATUS_OPTIONS}
        value={statusFilter || undefined}
        onChange={(v) => handleStatusFilter(v ?? "")}
        allowClear
      />
      <Input
        placeholder="Search by title or ref #..."
        className="sr-search-input"
        prefix={<i className="bx bx-search" />}
        value={searchQuery}
        onChange={handleSearch}
        allowClear
      />
      <button
        className="sr-filters-clear"
        onClick={() => {
          handleStatusFilter("");
          handleSearch({
            target: { value: "" },
          } as React.ChangeEvent<HTMLInputElement>);
        }}
        disabled={!hasActiveFilters}
        type="button"
      >
        Clear filters
      </button>
    </>
  );

  return (
    <div className="page tenant-portal-service-requests">
      <PageHeader
        title="Service Requests"
        subtitle="Submit and track your maintenance requests"
        withBreadcrumb={false}
        headerBtn={
          <Tooltip
            title={
              !maintenanceEnabled
                ? "Maintenance requests have been disabled by your property manager"
                : !isLeaseCheckLoading && !hasActiveLease
                  ? "You must have an active lease to submit a maintenance request"
                  : ""
            }
          >
            <span>
              <Button
                label="New Request"
                className="btn btn-primary"
                onClick={() =>
                  router.push(`/tenants/${uid}/service-requests/new`)
                }
                icon={<i className="bx bx-plus" />}
                disabled={!maintenanceEnabled || isLeaseCheckLoading || !hasActiveLease}
              />
            </span>
          </Tooltip>
        }
      />

      <div className="page-content">
        <CardGrid>
          <Card
            label="Active"
            value={stats?.open ?? 0}
            icon={<i className="bx bx-loader-alt" />}
            trend={{
              value: `${stats?.total ?? 0} total`,
              direction: "neutral",
            }}
          />
          <Card
            label="Completed"
            value={stats?.completed ?? 0}
            color="success"
            icon={<i className="bx bx-check-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
        </CardGrid>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table<MaintenanceListItem>
                columns={columns}
                dataSource={requests}
                loading={isLoading}
                rowKey="mruid"
                withHeader
                headerTitle="My Requests"
                showRowNumbers
                customFilters={filters}
                emptyText={
                  hasActiveFilters
                    ? "No requests match the selected filters"
                    : "You have not submitted any service requests yet"
                }
                pagination={{
                  pageSize: 10,
                  showSizeChanger: false,
                  showTotal: (total) =>
                    `${total} request${total !== 1 ? "s" : ""}`,
                }}
              />
            </Panel>
          </PanelsWrapper>
        </div>
      </div>
    </div>
  );
}
