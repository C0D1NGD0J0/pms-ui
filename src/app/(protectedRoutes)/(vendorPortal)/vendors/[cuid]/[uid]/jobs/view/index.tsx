import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import React, { useState, useMemo } from "react";
import { useEntitlements } from "@hooks/contexts";
import { Select } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { MR_STATUS_BADGE_MAP } from "@utils/statusMaps";
import { PanelsWrapper, Panel } from "@components/Panel";
import { renderTruncatedText } from "@src/components/Utils";
import { SRSnapshotModal } from "@components/ServiceRequest";
import { VENDOR_MAINTENANCE_STATUS_OPTIONS } from "@utils/constants";
import type { MRStatus } from "@interfaces/maintenanceRequest.interface";

import type { AssignmentRow } from "../hooks/useVendorJobsLogic";
import { useVendorJobsLogic } from "../hooks/useVendorJobsLogic";

interface VendorJobsViewProps {
  cuid: string;
  uid: string;
}

export function VendorJobsView({ cuid, uid }: VendorJobsViewProps) {
  const t = useTranslations("vendorPortal.jobs");
  const tPlan = useTranslations("vendorPortal.planReadOnly");
  const { hasFeature, entitlementsLoading } = useEntitlements();
  const isPlanReadOnly =
    !entitlementsLoading && !hasFeature("vendorManagement");
  const { rows, isLoading, statusFilter, setStatusFilter, isPrimaryVendor } =
    useVendorJobsLogic(cuid, uid);

  const STATUS_OPTS = [
    { value: "", label: t("allStatuses") },
    ...VENDOR_MAINTENANCE_STATUS_OPTIONS,
  ];

  const [selectedRow, setSelectedRow] = useState<AssignmentRow | null>(null);

  const columns: TableColumn<AssignmentRow>[] = useMemo(
    () => [
      ...(isPrimaryVendor
        ? [
            {
              title: t("technician"),
              dataIndex: "technicianName",
              render: (_: string, row: AssignmentRow) =>
                row.technicianName ? (
                  <div className="sr-assigned-cell">
                    <span className="sr-assigned-vendor">
                      {row.technicianName}
                    </span>
                    {row.technicianEmail && (
                      <span className="sr-assigned-technician">
                        {row.technicianEmail}
                      </span>
                    )}
                  </div>
                ) : (
                  <StatusBadge status="inactive">Unassigned</StatusBadge>
                ),
            },
          ]
        : []),
      {
        title: t("property"),
        dataIndex: "propertyAddress",
        render: (value: string) => renderTruncatedText(value, "200px"),
      },
      {
        title: t("job"),
        dataIndex: "title",
        render: (value: string, row: AssignmentRow) =>
          renderTruncatedText(value, "200px", () => setSelectedRow(row), true),
      },
      {
        title: t("status"),
        dataIndex: "status",
        render: (value: string) => (
          <StatusBadge
            status={MR_STATUS_BADGE_MAP[value as MRStatus] ?? "inactive"}
          >
            {value}
          </StatusBadge>
        ),
      },
      {
        title: t("filed"),
        dataIndex: "createdAt",
        render: (value: string) =>
          formatDate(value, { displayFormat: "relative" }),
      },
    ],
    [isPrimaryVendor, t]
  );

  const snapshot = selectedRow
    ? {
        mruid: selectedRow.mruid,
        cuid: selectedRow.cuid,
        title: selectedRow.title,
        status: selectedRow.status,
        category: selectedRow.category,
        priority: selectedRow.priority,
        property: selectedRow.propertyAddress,
        vendor: selectedRow.technicianName || undefined,
        date: formatDate(selectedRow.createdAt, {
          displayFormat: "shortMonth",
        }),
      }
    : null;

  const filters = (
    <Select
      id="jobs-status-filter"
      name="statusFilter"
      placeholder={t("allStatuses")}
      className="filter-select"
      options={STATUS_OPTS}
      value={statusFilter}
      onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
        setStatusFilter(e.target.value)
      }
    />
  );

  if (isLoading) {
    return <Loading description="Loading assignments..." size="regular" />;
  }

  return (
    <div className="page vendor-portal-jobs">
      <PageHeader
        title={isPrimaryVendor ? "Team Assignments" : "My Jobs"}
        subtitle={
          isPrimaryVendor
            ? "Current job assignments by technician"
            : "Jobs assigned to you"
        }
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
        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table<AssignmentRow>
              columns={columns}
              dataSource={rows}
              loading={isLoading}
              rowKey="mruid"
              withHeader
              headerTitle={isPrimaryVendor ? "Active Jobs" : "My Active Jobs"}
              showRowNumbers
              customFilters={filters}
              emptyText={
                statusFilter ? (
                  <EmptyState
                    icon={{ name: "bx-filter-alt", variant: "boxicon" }}
                    title="No matching jobs"
                    description="Try adjusting your filters to find what you're looking for."
                  />
                ) : (
                  <EmptyState
                    icon={{ name: "bx-briefcase", variant: "boxicon" }}
                    title="No jobs yet"
                    description="Jobs assigned to you will appear here."
                  />
                )
              }
            />
          </Panel>
        </PanelsWrapper>
      </div>

      <SRSnapshotModal
        isOpen={!!selectedRow}
        onClose={() => setSelectedRow(null)}
        snapshot={snapshot}
        detailHref={
          selectedRow
            ? `/vendors/${selectedRow.cuid}/${uid}/service-requests/${selectedRow.mruid}`
            : undefined
        }
      />
    </div>
  );
}
