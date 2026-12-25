import Link from "next/link";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { getDaysUntilExpiry } from "@utils/leaseHelpers";
import { PanelsWrapper, Panel } from "@components/Panel";
import { Button, Select } from "@components/FormElements";
import type {
  LeaseStatusEnum,
  LeaseListItem,
  LeaseTypeEnum,
} from "@interfaces/lease.interface";

import {
  STATUS_BADGE_MAP,
  formatLeaseType,
  STATUS_OPTIONS,
} from "../hooks/useTenantLeaseLogic";

interface TenantLeaseViewProps {
  cuid: string;
  uid: string;
  isLoading: boolean;
  activeLease: LeaseListItem | undefined;
  filteredLeases: LeaseListItem[];
  stats: { active: number; history: number };
  statusFilter: string;
  hasActiveFilter: boolean;
  setStatusFilter: (v: string) => void;
}

export function TenantLeaseView({
  cuid,
  uid,
  isLoading,
  activeLease,
  filteredLeases,
  stats,
  statusFilter,
  hasActiveFilter,
  setStatusFilter,
}: TenantLeaseViewProps) {
  const t = useTranslations("tenantPortal.lease");

  const columns: TableColumn<LeaseListItem>[] = useMemo(
    () => [
      {
        title: "Lease #",
        dataIndex: "leaseNumber",
        render: (value: string) => <span className="sr-ref-chip">{value}</span>,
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
        dataIndex: "rentAmount",
        render: (value: number, record: LeaseListItem) =>
          formatCurrency(value, record.currency),
      },
      {
        title: "Start",
        dataIndex: "startDate",
        render: (value: string) =>
          formatDate(value, { displayFormat: "numeric" }),
      },
      {
        title: "End",
        dataIndex: "endDate",
        render: (value: string) =>
          formatDate(value, { displayFormat: "numeric" }),
      },
      {
        title: "Status",
        dataIndex: "status",
        render: (value: LeaseStatusEnum) => {
          const badge = STATUS_BADGE_MAP[value] ?? {
            status: "inactive" as const,
            label: value,
          };
          return <StatusBadge status={badge.status}>{badge.label}</StatusBadge>;
        },
      },
      {
        title: "Actions",
        dataIndex: "luid",
        render: (luid: string) => (
          <div className="action-icons">
            <Link
              href={`/tenants/${cuid}/${uid}/lease/${luid}`}
              className="action-icon view-icon"
              title="View lease"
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
      <Select
        id="status-filter"
        name="statusFilter"
        placeholder="All Statuses"
        options={STATUS_OPTIONS}
        value={statusFilter}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
          setStatusFilter(e.target.value)
        }
      />
      {hasActiveFilter && (
        <Button
          variant="plain"
          className="sr-filters-clear"
          onClick={() => setStatusFilter("")}
          type="button"
        >
          Clear filters
        </Button>
      )}
    </>
  );

  return (
    <div className="page tenant-portal-lease">
      <PageHeader
        title={t("title")}
        subtitle="Your active lease and lease history"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <CardGrid>
          <Card
            label="Active Lease"
            value={stats.active}
            icon={<Icon name="bx-file" />}
            color={stats.active > 0 ? "success" : "default"}
          />
          {activeLease && (
            <Card
              label="Monthly Rent"
              value={formatCurrency(
                activeLease.rentAmount,
                activeLease.currency
              )}
              icon={<Icon name="bx-money" />}
              color="primary"
            />
          )}
          {activeLease &&
            (() => {
              const days = getDaysUntilExpiry(activeLease.endDate);
              const leaseEndColor =
                days != null && days < 0
                  ? "danger"
                  : days != null && days <= 30
                    ? "warning"
                    : "info";
              return (
                <Card
                  label="Lease Ends"
                  value={formatDate(activeLease.endDate, {
                    displayFormat: "numeric",
                  })}
                  icon={<Icon name="bx-calendar" />}
                  color={leaseEndColor}
                />
              );
            })()}
          <Card
            label="Previous Leases"
            value={stats.history}
            icon={<Icon name="bx-archive" />}
            color={stats.history > 0 ? "info" : "default"}
          />
        </CardGrid>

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
                  hasActiveFilter ? (
                    <EmptyState
                      icon={{ name: "bx-filter-alt", variant: "boxicon" }}
                      title="No Matching Leases"
                      description="No leases match the selected filter."
                      action={
                        <Button
                          className="btn-secondary btn-sm"
                          onClick={() => setStatusFilter("")}
                          type="button"
                          icon={<Icon name="bx-x" />}
                          label="Clear Filter"
                        />
                      }
                    />
                  ) : (
                    <EmptyState
                      icon={{ name: "bx-file", variant: "boxicon" }}
                      title="No Leases"
                      description="No leases found for your account."
                    />
                  )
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
