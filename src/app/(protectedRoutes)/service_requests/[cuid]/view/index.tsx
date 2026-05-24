import Link from "next/link";
import React, { useMemo } from "react";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { Button, Select } from "@components/FormElements";
import { renderTruncatedText } from "@src/components/Utils";
import { PageHeader } from "@components/PageElements/Header";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { IUnifiedPermissions } from "@interfaces/permission.interface";
import type { MaintenanceRequest } from "@hooks/useMaintenanceRequests";
import { MR_STATUS_BADGE_MAP, MR_STATUS_LABEL } from "@utils/statusMaps";
import type {
  MaintenanceListItem,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";
import {
  MAINTENANCE_CATEGORY_OPTIONS,
  MAINTENANCE_PRIORITY_OPTIONS,
  MAINTENANCE_STATUS_OPTIONS,
} from "@utils/constants";

interface PropertyGroup {
  key: string;
  propertyAddress: string;
  requests: MaintenanceRequest[];
  counts: Partial<Record<MRStatus, number>>;
  total: number;
}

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
  const grouped = useMemo<PropertyGroup[]>(() => {
    const map = new Map<string, PropertyGroup>();
    for (const r of requests) {
      const key = r.propertyAddress || "Unknown Property";
      if (!map.has(key)) {
        map.set(key, {
          key,
          propertyAddress: key,
          requests: [],
          counts: {},
          total: 0,
        });
      }
      const group = map.get(key)!;
      group.requests.push(r);
      group.counts[r.status] = (group.counts[r.status] ?? 0) + 1;
      group.total++;
    }
    return Array.from(map.values());
  }, [requests]);

  const groupColumns = useMemo<TableColumn<PropertyGroup>[]>(
    () => [
      {
        title: "Property",
        dataIndex: "propertyAddress",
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
            {renderTruncatedText(value, "120px")}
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
              <i className="bx bx-show" />
            </Link>
          </div>
        ),
      },
    ],
    [cuid]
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
      icon={<i className="bx bx-plus" />}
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
        <input
          type="text"
          className="search-input"
          placeholder="Search by title or ref #..."
          value={searchQuery}
          onChange={handleSearch}
        />
        <button className="search-btn" type="button" tabIndex={-1}>
          <i className="bx bx-search" />
        </button>
      </div>
      {hasActiveFilters && (
        <button
          className="sr-clear-btn"
          onClick={clearFilters}
          type="button"
          title="Clear filters"
        >
          <i className="bx bx-x" />
        </button>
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
            icon={<i className="bx bx-folder-open" />}
            trend={{
              value: `${stats?.total ?? 0} total`,
              direction: "neutral",
            }}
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
              <Table<PropertyGroup>
                columns={groupColumns}
                dataSource={grouped}
                loading={isLoading}
                rowKey="key"
                tableVariant="alt-2"
                withHeader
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
                    `${total} propert${total !== 1 ? "ies" : "y"}`,
                }}
                expandable={{
                  expandedRowRender: (group) => (
                    <Table<MaintenanceRequest>
                      columns={subColumns}
                      dataSource={group.requests}
                      rowKey="mruid"
                      tableVariant="alt-2"
                      pagination={false}
                    />
                  ),
                  defaultExpandAllRows: grouped.length === 1,
                  rowExpandable: (group) => group.requests.length > 0,
                }}
              />
            </Panel>
          </PanelsWrapper>
        </div>
      </div>
    </div>
  );
}
