import Link from "next/link";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { useEntitlements } from "@hooks/contexts";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { renderTruncatedText } from "@src/components/Utils";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { VENDOR_MAINTENANCE_STATUS_OPTIONS } from "@utils/constants";
import { FormInput, Select, Button } from "@components/FormElements";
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
  const t = useTranslations("vendorPortal.serviceRequests");
  const tPlan = useTranslations("vendorPortal.planReadOnly");
  // The PM's plan dropped vendor management: past jobs stay viewable
  const { hasFeature, entitlementsLoading } = useEntitlements();
  const isPlanReadOnly =
    !entitlementsLoading && !hasFeature("vendorManagement");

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
          <span className="sr-title-cell">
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
              className="sr-view-link"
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
          options={VENDOR_MAINTENANCE_STATUS_OPTIONS}
          value={statusFilter}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            setStatusFilter(e.target.value)
          }
        />
        <FormInput
          name="searchQuery"
          type="search"
          placeholder="Search by title or ref #..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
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
    <div className="page vendor-portal-service-requests">
      <PageHeader
        title={t("title")}
        subtitle="View and manage your assigned service requests"
        withBreadcrumb={false}
      />

      <div className="page-content">
        {isPlanReadOnly && (
          <Banner
            type="info"
            icon="bx-info-circle"
            title={tPlan("title")}
            description={tPlan("description")}
          />
        )}
        <CardGrid cols={4}>
          <Card
            label="Assigned"
            value={stats.assigned}
            color="warning"
            icon={<Icon name="bx-user-check" />}
            trend={{ value: "New jobs", direction: "neutral" }}
          />
          <Card
            label="In Progress"
            value={stats.inProgress}
            icon={<Icon name="bx-time-five" />}
            trend={{ value: "Active work", direction: "neutral" }}
          />
          <Card
            label="Invoice Submitted"
            value={stats.invoicePending}
            color="warning"
            icon={<Icon name="bx-receipt" />}
            trend={{ value: "Awaiting payment", direction: "neutral" }}
          />
          <Card
            label="Completed"
            value={stats.completed}
            color="success"
            icon={<Icon name="bx-check-circle" />}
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
                tableVariant="alt-2"
                withHeader
                headerTitle="Assigned to Me"
                showRowNumbers
                customFilters={filters}
                emptyText={
                  hasActiveFilters ? (
                    <EmptyState
                      icon={{ name: "bx-filter-alt", variant: "boxicon" }}
                      title="No matching requests"
                      description="Try adjusting your filters to find what you're looking for."
                    />
                  ) : (
                    <EmptyState
                      icon={{ name: "bx-wrench", variant: "boxicon" }}
                      title="No assigned requests"
                      description="Service requests assigned to you will appear here."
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
