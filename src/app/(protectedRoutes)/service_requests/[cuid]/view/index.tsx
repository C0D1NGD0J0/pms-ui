import Link from "next/link";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { renderTruncatedText } from "@src/components/Utils";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { FormInput, Button, Select } from "@components/FormElements";
import { IUnifiedPermissions } from "@interfaces/permission.interface";
import type { MaintenanceRequest } from "@hooks/useMaintenanceRequests";
import { type PropertyGroup, groupByProperty } from "@utils/groupByProperty";
import type {
  MaintenanceListItem,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";
import {
  AI_TRIAGE_BADGE_MAP,
  MR_STATUS_BADGE_MAP,
  getAITriageStatus,
  MR_STATUS_LABEL,
} from "@utils/statusMaps";
import {
  MAINTENANCE_CATEGORY_OPTIONS,
  MAINTENANCE_PRIORITY_OPTIONS,
  MAINTENANCE_STATUS_OPTIONS,
} from "@utils/constants";

interface ServiceRequestsViewProps {
  cuid: string;
  requests: MaintenanceRequest[];
  stats: {
    open?: number;
    inProgress?: number;
    completed?: number;
    pendingInvoices?: number;
    total?: number;
  } | null;
  isLoading: boolean;
  pagination: { page: number; limit: number };
  totalCount: number;
  handlePageChange: (page: number) => void;
  permissions: IUnifiedPermissions;
  statusFilter: string;
  priorityFilter: string;
  categoryFilter: string;
  searchQuery: string;
  hasActiveFilters: boolean;
  handleStatusFilter: (v: string) => void;
  handlePriorityFilter: (v: string) => void;
  handleCategoryFilter: (v: string) => void;
  handleSearch: (e: React.ChangeEvent<HTMLInputElement>) => void;
  clearFilters: () => void;
  handleNewRequest: () => void;
}

export function ServiceRequestsView({
  cuid,
  requests,
  stats,
  isLoading,
  pagination,
  totalCount,
  handlePageChange,
  permissions,
  statusFilter,
  priorityFilter,
  categoryFilter,
  searchQuery,
  hasActiveFilters,
  handleStatusFilter,
  handlePriorityFilter,
  handleCategoryFilter,
  handleSearch,
  clearFilters,
  handleNewRequest,
}: ServiceRequestsViewProps) {
  const grouped = useMemo(
    () =>
      groupByProperty(
        requests,
        (r) => r.propertyAddress,
        (r) => r.status
      ),
    [requests]
  );

  const groupColumns = useMemo<
    TableColumn<PropertyGroup<MaintenanceRequest>>[]
  >(
    () => [
      {
        title: "Property",
        dataIndex: "propertyLabel",
        render: (value: string) => (
          <span className="sr-property-group-name">{value}</span>
        ),
      },
      {
        title: "Requests",
        dataIndex: "total",
        width: 100,
        render: (value: number) => (
          <span className="sr-group-count">
            {value} {value === 1 ? "request" : "requests"}
          </span>
        ),
      },
      {
        title: "Status Summary",
        dataIndex: "counts",
        render: (counts: Partial<Record<MRStatus, number>>) => (
          <div className="sr-group-status-pills">
            {(Object.entries(counts) as [MRStatus, number][]).map(
              ([status, count]) => (
                <StatusBadge
                  key={status}
                  status={MR_STATUS_BADGE_MAP[status] ?? "inactive"}
                >
                  {count} {MR_STATUS_LABEL[status] ?? status}
                </StatusBadge>
              )
            )}
          </div>
        ),
      },
    ],
    []
  );

  const columns = useMemo<TableColumn<MaintenanceRequest>[]>(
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
          <span className="sr-title-cell">
            {renderTruncatedText(value, "320px")}
          </span>
        ),
      },
      {
        title: "Priority",
        dataIndex: "priority",
        render: (value: MRPriority) => {
          const lower = value.toLowerCase() as MRPriority;
          const label = lower.charAt(0).toUpperCase() + lower.slice(1);
          return <PriorityBadge priority={lower}>{label}</PriorityBadge>;
        },
      },
      {
        title: "Status",
        dataIndex: "status",
        render: (value: MRStatus, row: MaintenanceListItem) => {
          if (row.invoice?.status === "paid") {
            return <StatusBadge status="completed">Invoice Paid</StatusBadge>;
          }
          if (row.invoice?.status === "approved") {
            return (
              <StatusBadge status="completed">Invoice Approved</StatusBadge>
            );
          }
          const status = MR_STATUS_BADGE_MAP[value] ?? "inactive";
          const label = MR_STATUS_LABEL[value] ?? value;
          return <StatusBadge status={status}>{label}</StatusBadge>;
        },
      },
      ...(permissions.isManagerOrAbove
        ? [
            {
              title: "AI",
              dataIndex: "aiAnalysis" as keyof MaintenanceRequest,
              render: (_: unknown, row: MaintenanceListItem) => {
                const status = getAITriageStatus(row.aiAnalysis);
                if (status === "none") return null;
                const badge = AI_TRIAGE_BADGE_MAP[status];
                return (
                  <StatusBadge status={badge.status}>{badge.label}</StatusBadge>
                );
              },
            },
          ]
        : []),
      {
        title: "Property",
        dataIndex: "propertyAddress",
        render: (value: string) => renderTruncatedText(value, "200px"),
      },
      {
        title: "Assigned To",
        dataIndex: "vendorName",
        render: (value: string | null, record: MaintenanceRequest) => {
          if (!value) return <span className="sr-unassigned">Unassigned</span>;
          return (
            <div className="sr-assigned-cell">
              <span className="sr-assigned-vendor">{value}</span>
              {record.assignedTechnician?.name && (
                <span className="sr-assigned-technician">
                  {record.assignedTechnician.name}
                </span>
              )}
            </div>
          );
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
        render: (_: string, record: MaintenanceRequest) => (
          <div className="action-icons">
            <Link
              href={`/service_requests/${cuid}/${record.mruid}`}
              className="action-icon view-icon"
              title="View request"
            >
              <Icon name="bx-show" />
            </Link>
          </div>
        ),
      },
    ],
    [cuid, permissions.isManagerOrAbove]
  );

  // Sub-table columns — same as above minus the Property column (it's the group header)
  const subColumns = useMemo(
    () => columns.filter((c) => c.dataIndex !== "propertyAddress"),
    [columns]
  );

  const headerButton = !permissions.isVendor ? (
    <Button
      label="New Request"
      className="btn btn-primary"
      onClick={handleNewRequest}
      icon={<Icon name="bx-plus" />}
      disabled={!permissions.isSubscriptionActive}
    />
  ) : null;

  const filters = (
    <>
      <div className="filter-options">
        <Select
          id="status-filter"
          name="statusFilter"
          placeholder="All Statuses"
          className="filter-select"
          options={MAINTENANCE_STATUS_OPTIONS}
          value={statusFilter}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            handleStatusFilter(e.target.value)
          }
        />
        <Select
          id="priority-filter"
          name="priorityFilter"
          placeholder="All Priorities"
          className="filter-select"
          options={MAINTENANCE_PRIORITY_OPTIONS}
          value={priorityFilter}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            handlePriorityFilter(e.target.value)
          }
        />
        <Select
          id="category-filter"
          name="categoryFilter"
          placeholder="All Categories"
          className="filter-select"
          options={MAINTENANCE_CATEGORY_OPTIONS}
          value={categoryFilter}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            handleCategoryFilter(e.target.value)
          }
        />
      </div>
      <div className="search-bar">
        <FormInput
          name="search"
          className="search-input"
          placeholder="Search by title or ref #..."
          value={searchQuery}
          onChange={handleSearch}
        />
        <Button
          variant="plain"
          className="search-btn"
          type="button"
          tabIndex={-1}
        >
          <Icon name="bx-search" />
        </Button>
      </div>
      {hasActiveFilters && (
        <Button
          variant="plain"
          className="sr-clear-btn"
          onClick={clearFilters}
          type="button"
          title="Clear filters"
        >
          <Icon name="bx-x" />
        </Button>
      )}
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
            icon={<Icon name="bx-folder-open" />}
            trend={{
              value: `${stats?.total ?? 0} total`,
              direction: "neutral",
            }}
          />
          <Card
            label="In Progress"
            value={stats?.inProgress ?? 0}
            color="warning"
            icon={<Icon name="bx-time-five" />}
            trend={{ value: "Active work", direction: "neutral" }}
          />
          <Card
            label="Completed"
            value={stats?.completed ?? 0}
            color="success"
            icon={<Icon name="bx-check-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="Pending Invoices"
            value={stats?.pendingInvoices ?? 0}
            color="danger"
            icon={<Icon name="bx-receipt" />}
            trend={{ value: "Needs review", direction: "neutral" }}
          />
        </CardGrid>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table<PropertyGroup<MaintenanceRequest>>
                columns={groupColumns}
                dataSource={grouped}
                loading={isLoading}
                rowKey="key"
                tableVariant="alt-2"
                withHeader
                customFilters={filters}
                emptyText={
                  hasActiveFilters ? (
                    <EmptyState
                      icon={{ name: "bx-filter-alt", variant: "boxicon" }}
                      title="No Matching Requests"
                      description="No requests match the selected filters. Try adjusting your criteria."
                      action={
                        <Button
                          label="Clear Filters"
                          className="btn btn-secondary btn-sm"
                          onClick={clearFilters}
                          icon={<Icon name="bx-x" />}
                        />
                      }
                    />
                  ) : (
                    <EmptyState
                      icon={{ name: "bx-wrench", variant: "boxicon" }}
                      title="No Service Requests"
                      description="Create a request when maintenance is needed."
                      action={
                        !permissions.isVendor ? (
                          <Button
                            label="New Request"
                            className="btn btn-primary btn-sm"
                            onClick={handleNewRequest}
                            icon={<Icon name="bx-plus" />}
                          />
                        ) : undefined
                      }
                    />
                  )
                }
                pagination={{
                  current: pagination.page,
                  pageSize: pagination.limit,
                  total: totalCount,
                  onChange: handlePageChange,
                  showSizeChanger: false,
                  showTotal: (total) =>
                    `${total} request${total !== 1 ? "s" : ""}`,
                }}
                expandable={{
                  expandedRowRender: (group) => (
                    <Table<MaintenanceRequest>
                      columns={subColumns}
                      dataSource={group.items}
                      rowKey="mruid"
                      tableVariant="alt-2"
                      pagination={false}
                    />
                  ),
                  defaultExpandAllRows: grouped.length === 1,
                  rowExpandable: (group) => group.items.length > 0,
                }}
              />
            </Panel>
          </PanelsWrapper>
        </div>
      </div>
    </div>
  );
}
