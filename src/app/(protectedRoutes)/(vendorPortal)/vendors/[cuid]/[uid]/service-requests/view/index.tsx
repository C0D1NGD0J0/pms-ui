import Link from "next/link";
import { Select, Input } from "antd";
import React, { useMemo } from "react";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PageHeader } from "@components/PageElements/Header";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import type { StatusBadgeProps } from "@components/Badge/StatusBadge";
import type {
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

import type { VendorListItem } from "../hooks";

const STATUS_OPTIONS = [
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_BADGE_MAP: Record<
  MRStatus,
  { status: StatusBadgeProps["status"]; label: string }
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

interface VendorServiceRequestsViewProps {
  cuid: string;
  uid: string;
  isLoading: boolean;
  requests: VendorListItem[];
  stats: { assigned: number; inProgress: number; completed: number };
  statusFilter: string;
  searchQuery: string;
  hasActiveFilters: boolean;
  setStatusFilter: (v: string) => void;
  setSearchQuery: (v: string) => void;
  clearFilters: () => void;
}

export function VendorServiceRequestsView({
  cuid,
  uid,
  isLoading,
  requests,
  stats,
  statusFilter,
  searchQuery,
  hasActiveFilters,
  setStatusFilter,
  setSearchQuery,
  clearFilters,
}: VendorServiceRequestsViewProps) {
  const columns: TableColumn<VendorListItem>[] = useMemo(
    () => [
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
        title: "Property",
        dataIndex: "propertyAddress",
      },
      {
        title: "Scheduled",
        dataIndex: "scheduledDate",
        render: (value: string | undefined) =>
          value ? (
            formatDate(value, { displayFormat: "numeric" })
          ) : (
            <span className="sr-unassigned">Not scheduled</span>
          ),
      },
      {
        title: "Actions",
        dataIndex: "mruid",
        render: (_: string, record: VendorListItem) => (
          <div className="action-icons">
            <Link
              href={`/vendors/${cuid}/${uid}/service-requests/${record.mruid}`}
              className="action-icon view-icon"
              title="View request"
            >
              <i className="bx bx-show" />
            </Link>
          </div>
        ),
      },
    ],
    [cuid, uid]
  );

  const filters = (
    <>
      <Select
        placeholder="All Statuses"
        className="sr-filter-select"
        options={STATUS_OPTIONS}
        value={statusFilter || undefined}
        onChange={(v) => setStatusFilter(v ?? "")}
        allowClear
      />
      <Input
        placeholder="Search by title or ref #..."
        className="sr-search-input"
        prefix={<i className="bx bx-search" />}
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        allowClear
      />
      <button
        className="sr-filters-clear"
        onClick={clearFilters}
        disabled={!hasActiveFilters}
        type="button"
      >
        Clear filters
      </button>
    </>
  );

  return (
    <div className="page vendor-portal-service-requests">
      <PageHeader
        title="Service Requests"
        subtitle="View and manage your assigned service requests"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <CardGrid>
          <Card
            label="Assigned"
            value={stats.assigned}
            color="warning"
            icon={<i className="bx bx-user-check" />}
            trend={{ value: "Awaiting action", direction: "neutral" }}
          />
          <Card
            label="In Progress"
            value={stats.inProgress}
            icon={<i className="bx bx-time-five" />}
            trend={{ value: "Active work", direction: "neutral" }}
          />
          <Card
            label="Completed"
            value={stats.completed}
            color="success"
            icon={<i className="bx bx-check-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
        </CardGrid>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table<VendorListItem>
                columns={columns}
                dataSource={requests}
                loading={isLoading}
                rowKey="mruid"
                withHeader
                headerTitle="Assigned to Me"
                showRowNumbers
                customFilters={filters}
                emptyText={
                  hasActiveFilters
                    ? "No requests match the selected filters"
                    : "You have no assigned service requests"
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
