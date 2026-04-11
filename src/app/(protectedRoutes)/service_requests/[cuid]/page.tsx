"use client";

import React from "react";
import Link from "next/link";
import { Select, Input } from "antd";
import { useRouter } from "next/navigation";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { withClientAccess } from "@hooks/permissionHOCs";
import { PageHeader } from "@components/PageElements/Header";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

import {
  useMaintenanceList,
  MaintenanceRequest,
  MRPriority,
  MRStatus,
} from "./hooks";

// ── Types ─────────────────────────────────────────────────────────────────────

interface ServiceRequestsPageProps {
  params: Promise<{ cuid: string }>;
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

const PRIORITY_OPTIONS = [
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const CATEGORY_OPTIONS = [
  { value: "plumbing", label: "Plumbing" },
  { value: "electrical", label: "Electrical" },
  { value: "hvac", label: "HVAC" },
  { value: "appliance", label: "Appliance" },
  { value: "structural", label: "Structural" },
  { value: "cosmetic", label: "Cosmetic" },
  { value: "pest_control", label: "Pest Control" },
  { value: "landscaping", label: "Landscaping" },
  { value: "general", label: "General" },
  { value: "other", label: "Other" },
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

function ServiceRequestsPage({ params }: ServiceRequestsPageProps) {
  const { cuid } = React.use(params);
  const router = useRouter();
  const permissions = useUnifiedPermissions();

  const {
    requests,
    stats,
    isLoading,
    statusFilter,
    priorityFilter,
    categoryFilter,
    searchQuery,
    handleStatusFilter,
    handlePriorityFilter,
    handleCategoryFilter,
    handleSearch,
  } = useMaintenanceList(cuid);

  const hasActiveFilters =
    !!statusFilter || !!priorityFilter || !!categoryFilter || !!searchQuery;

  const clearFilters = () => {
    handleStatusFilter("");
    handlePriorityFilter("");
    handleCategoryFilter("");
    handleSearch({ target: { value: "" } } as React.ChangeEvent<HTMLInputElement>);
  };

  // ── Table columns ──────────────────────────────────────────────────────────

  const columns: TableColumn<MaintenanceRequest>[] = [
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
      title: "Assigned To",
      dataIndex: "vendorName",
      render: (value: string | null) =>
        value ?? <span className="sr-unassigned">Unassigned</span>,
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
      render: (_: string, record: MaintenanceRequest) => (
        <div className="action-icons">
          <Link
            href={`/service_requests/${cuid}/${record.mruid}`}
            className="action-icon view-icon"
            title="View request"
          >
            <i className="bx bx-show" />
          </Link>
        </div>
      ),
    },
  ];

  // ── Render ─────────────────────────────────────────────────────────────────

  const headerButton = !permissions.isVendor ? (
    <Button
      label="New Request"
      className="btn btn-primary"
      onClick={() => router.push(`/service_requests/${cuid}/new`)}
      icon={<i className="bx bx-plus" />}
    />
  ) : null;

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
      <Select
        placeholder="All Priorities"
        className="sr-filter-select"
        options={PRIORITY_OPTIONS}
        value={priorityFilter || undefined}
        onChange={(v) => handlePriorityFilter(v ?? "")}
        allowClear
      />
      <Select
        placeholder="All Categories"
        className="sr-filter-select"
        options={CATEGORY_OPTIONS}
        value={categoryFilter || undefined}
        onChange={(v) => handleCategoryFilter(v ?? "")}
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
        onClick={clearFilters}
        disabled={!hasActiveFilters}
        type="button"
      >
        Clear filters
      </button>
    </>
  );

  return (
    <div className="page-container">
      <div className="page service-requests-page">
        <PageHeader
          title="Service Requests"
          headerBtn={headerButton}
          breadcrumbItems={[
            { title: "Dashboard", href: "/dashboard" },
            { title: "Service Requests" },
          ]}
        />

        <CardGrid>
          <Card
            label="Open"
            value={stats?.open ?? 0}
            icon={<i className="bx bx-folder-open" />}
            trend={{ value: `${stats?.total ?? 0} total`, direction: "neutral" }}
          />
          <Card
            label="In Progress"
            value={stats?.inProgress ?? 0}
            color="warning"
            icon={<i className="bx bx-time-five" />}
            trend={{ value: "Active work", direction: "neutral" }}
          />
          <Card
            label="Completed"
            value={stats?.completed ?? 0}
            color="success"
            icon={<i className="bx bx-check-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="Pending Invoices"
            value={stats?.pendingInvoices ?? 0}
            color="danger"
            icon={<i className="bx bx-receipt" />}
            trend={{ value: "Needs review", direction: "neutral" }}
          />
        </CardGrid>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table<MaintenanceRequest>
                columns={columns}
                dataSource={requests}
                loading={isLoading}
                rowKey="mruid"
                withHeader
                headerTitle="All Requests"
                showRowNumbers
                customFilters={filters}
                emptyText={
                  hasActiveFilters
                    ? "No requests match the selected filters"
                    : "No service requests yet"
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

export default withClientAccess(ServiceRequestsPage);
