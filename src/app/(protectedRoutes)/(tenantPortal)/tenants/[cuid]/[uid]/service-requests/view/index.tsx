import Link from "next/link";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { humanize } from "@utils/helpers";
import { useTranslations } from "next-intl";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { MAINTENANCE_STATUS_OPTIONS } from "@utils/constants";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { MR_STATUS_BADGE_MAP, MR_STATUS_LABEL } from "@utils/statusMaps";
import { FormInput, Tooltip, Select, Button } from "@components/FormElements";
import type {
  MaintenanceListItem,
  MaintenanceStats,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

interface TenantServiceRequestsViewProps {
  cuid: string;
  uid: string;
  requests: MaintenanceListItem[];
  stats: MaintenanceStats | null;
  isLoading: boolean;
  isLeaseCheckLoading: boolean;
  canFileRequest: boolean;
  statusFilter: string;
  searchQuery: string;
  hasActiveFilters: boolean;
  handleStatusFilter: (v: string) => void;
  handleSearch: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleNewRequest: () => void;
  handleClearFilters: () => void;
  isFormerTenant: boolean;
  isPendingDeactivation: boolean;
  maintenanceEnabled: boolean;
}

export function TenantServiceRequestsView({
  cuid,
  uid,
  requests,
  stats,
  isLoading,
  isLeaseCheckLoading,
  canFileRequest,
  statusFilter,
  searchQuery,
  hasActiveFilters,
  handleStatusFilter,
  handleSearch,
  handleNewRequest,
  handleClearFilters,
  isFormerTenant,
  isPendingDeactivation,
  maintenanceEnabled,
}: TenantServiceRequestsViewProps) {
  const t = useTranslations("tenantPortal.serviceRequests");

  const columns: TableColumn<MaintenanceListItem>[] = useMemo(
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
        render: (value: string) => {
          return humanize(value);
        },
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
          const label = MR_STATUS_LABEL[value] ?? value;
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
              href={`/tenants/${cuid}/${uid}/service-requests/${record.mruid}`}
              className="action-icon view-icon"
              title="View request"
            >
              <Icon name="bx-show" />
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
          options={MAINTENANCE_STATUS_OPTIONS}
          value={statusFilter}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            handleStatusFilter(e.target.value)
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
          onClick={handleClearFilters}
          type="button"
          title="Clear filters"
        >
          <Icon name="bx-x" />
        </Button>
      )}
    </>
  );

  return (
    <div className="page tenant-portal-service-requests">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        withBreadcrumb={false}
        headerBtn={
          <Tooltip
            content={
              isFormerTenant
                ? t("leaseEnded")
                : !maintenanceEnabled
                  ? t("maintenanceDisabled")
                  : !isLeaseCheckLoading && !canFileRequest
                    ? t("activeLeaseRequired")
                    : ""
            }
            disabled={
              !isFormerTenant &&
              maintenanceEnabled &&
              !isLeaseCheckLoading &&
              canFileRequest
            }
          >
            <span>
              <Button
                label={t("newRequest")}
                className="btn btn-primary"
                onClick={handleNewRequest}
                icon={<Icon name="bx-plus" />}
                disabled={
                  isFormerTenant ||
                  isPendingDeactivation ||
                  !maintenanceEnabled ||
                  isLeaseCheckLoading ||
                  !canFileRequest
                }
              />
            </span>
          </Tooltip>
        }
      />

      <div className="page-content">
        <CardGrid>
          <Card
            label={t("active")}
            value={stats?.open ?? 0}
            icon={<Icon name="bx-loader-alt" />}
            trend={{
              value: `${stats?.total ?? 0} total`,
              direction: "neutral",
            }}
          />
          <Card
            label={t("completed")}
            value={stats?.completed ?? 0}
            color="success"
            icon={<Icon name="bx-check-circle" />}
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
                tableVariant="alt-2"
                withHeader
                headerTitle={t("myRequests")}
                showRowNumbers
                customFilters={filters}
                emptyText={
                  hasActiveFilters ? (
                    <EmptyState
                      icon={{ name: "bx-filter-alt", variant: "boxicon" }}
                      title={t("noMatchingRequests")}
                      description="Try adjusting your filters to find what you're looking for."
                      action={
                        <Button
                          label="Clear Filters"
                          className="btn btn-secondary btn-sm"
                          onClick={handleClearFilters}
                          icon={<Icon name="bx-x" />}
                        />
                      }
                    />
                  ) : (
                    <EmptyState
                      icon={{ name: "bx-wrench", variant: "boxicon" }}
                      title={t("noRequestsYet")}
                      description="Submit a request when something needs fixing."
                      action={
                        canFileRequest &&
                        maintenanceEnabled &&
                        !isFormerTenant &&
                        !isPendingDeactivation ? (
                          <Button
                            label={t("newRequest")}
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
