import Link from "next/link";
import { Select, Input } from "antd";
import React, { useMemo } from "react";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PageHeader } from "@components/PageElements/Header";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { MR_STATUS_BADGE_MAP, MR_STATUS_LABEL } from "@utils/statusMaps";
import type {
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

import type { VendorListItem } from "../hooks";

const STATUS_OPTIONS = [
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In Progress" },
  { value: "awaiting_invoice", label: "Invoice Submitted" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

// Vendor-perspective overrides for SR status labels
const VENDOR_STATUS_LABEL: Partial<Record<MRStatus, string>> = {
  awaiting_invoice: "Invoice Submitted",
};

const formatCategory = (cat: string) =>
  cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

interface VendorServiceRequestsViewProps {
  cuid: string;
  uid: string;
  isLoading: boolean;
  requests: VendorListItem[];
  stats: { assigned: number; inProgress: number; invoicePending: number; completed: number };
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
          const status = MR_STATUS_BADGE_MAP[value] ?? "inactive";
          const label = VENDOR_STATUS_LABEL[value] ?? MR_STATUS_LABEL[value] ?? value;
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
      <Button
        label="Clear filters"
        className="btn btn-sm btn-outline"
        onClick={clearFilters}
        disabled={!hasActiveFilters}
        type="button"
      />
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
        <CardGrid cols={4}>
          <Card
            label="Assigned"
            value={stats.assigned}
            color="warning"
            icon={<i className="bx bx-user-check" />}
            trend={{ value: "New jobs", direction: "neutral" }}
          />
          <Card
            label="In Progress"
            value={stats.inProgress}
            icon={<i className="bx bx-time-five" />}
            trend={{ value: "Active work", direction: "neutral" }}
          />
          <Card
            label="Invoice Submitted"
            value={stats.invoicePending}
            color="warning"
            icon={<i className="bx bx-receipt" />}
            trend={{ value: "Awaiting payment", direction: "neutral" }}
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
