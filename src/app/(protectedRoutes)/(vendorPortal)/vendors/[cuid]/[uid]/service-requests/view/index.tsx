import Link from "next/link";
import React, { useMemo } from "react";
import { Select } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { renderTruncatedText } from "@src/components/Utils";
import { PageHeader } from "@components/PageElements/Header";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { VENDOR_MAINTENANCE_STATUS_OPTIONS } from "@utils/constants";
import { MR_STATUS_BADGE_MAP, MR_STATUS_LABEL } from "@utils/statusMaps";
import type {
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

import type { VendorListItem } from "../hooks";

// Vendor-perspective overrides for SR status labels
const VENDOR_STATUS_LABEL: Partial<Record<MRStatus, string>> = {
  awaiting_invoice: "Invoice Submitted",
};

const formatCategory = (cat: string) =>
  cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toLowerCase());

interface VendorServiceRequestsViewProps {
  cuid: string;
  uid: string;
  isLoading: boolean;
  requests: VendorListItem[];
  stats: {
    assigned: number;
    inProgress: number;
    invoicePending: number;
    completed: number;
  };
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
          <span className="sr-title-cell">
            {renderTruncatedText(value, "150px")}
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
        render: (value: MRPriority) => {
          const lower = value.toLowerCase() as MRPriority;
          const label = lower.charAt(0).toUpperCase() + lower.slice(1);
          return <PriorityBadge priority={lower}>{label}</PriorityBadge>;
        },
      },
      {
        title: "Status",
        dataIndex: "status",
        render: (value: MRStatus) => {
          const status = MR_STATUS_BADGE_MAP[value] ?? "inactive";
          const label =
            VENDOR_STATUS_LABEL[value] ?? MR_STATUS_LABEL[value] ?? value;
          return <StatusBadge status={status}>{label}</StatusBadge>;
        },
      },
      {
        title: "Property",
        dataIndex: "propertyAddress",
        render: (value: string) => (
          <span className="sr-property-cell">
            {renderTruncatedText(value, "150px")}
          </span>
        ),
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
      <div className="filter-options">
        <Select
          id="sr-status-filter"
          name="statusFilter"
          placeholder="All Statuses"
          className="filter-select"
          options={VENDOR_MAINTENANCE_STATUS_OPTIONS}
          value={statusFilter}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            setStatusFilter(e.target.value)
          }
        />
      </div>
      <div className="search-bar">
        <input
          type="text"
          className="search-input"
          placeholder="Search by title or ref #..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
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
