import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { StatusBadge } from "@components/Badge/StatusBadge";
import {
  IInspectionListItem,
  InspectionType,
} from "@interfaces/inspection.interface";
import {
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUS_BADGE,
  INSPECTION_TYPE_LABELS,
  INSPECTION_TYPE_BADGE,
} from "@components/Inspection";

import { getActionForInspection } from "../hooks";

interface TenantInspectionListViewProps {
  cuid: string;
  uid: string;
  inspections: IInspectionListItem[];
  totalCount: number;
  isLoading: boolean;
  pagination: {
    page: number;
    limit: number;
    order?: "asc" | "desc" | "";
  };
  searchQuery: string;
  handlePageChange: (page: number, pageSize?: number) => void;
  handleSearch: (search: string) => void;
  handleRowClick: (record: IInspectionListItem) => void;
}

export function TenantInspectionListView({
  cuid,
  uid,
  inspections,
  totalCount,
  isLoading,
  pagination,
  searchQuery,
  handlePageChange,
  handleSearch,
  handleRowClick,
}: TenantInspectionListViewProps) {
  const columns = useMemo<TableColumn<IInspectionListItem>[]>(
    () => [
      {
        title: "Property",
        dataIndex: "propertyName",
        render: (_: unknown, record: IInspectionListItem) =>
          `${record.propertyName || "—"}, Unit ${record.unitNumber || "—"}`,
      },
      {
        title: "Type",
        dataIndex: "type",
        render: (value: InspectionType) => (
          <StatusBadge status={INSPECTION_TYPE_BADGE[value]}>
            {INSPECTION_TYPE_LABELS[value]}
          </StatusBadge>
        ),
      },
      {
        title: "Status",
        dataIndex: "status",
        render: (value: string) => {
          const status =
            INSPECTION_STATUS_BADGE[
              value as keyof typeof INSPECTION_STATUS_BADGE
            ] || "inactive";
          const label =
            INSPECTION_STATUS_LABELS[
              value as keyof typeof INSPECTION_STATUS_LABELS
            ] || value;
          return <StatusBadge status={status}>{label}</StatusBadge>;
        },
      },
      {
        title: "Scheduled",
        dataIndex: "scheduledDate",
        render: (value: string) =>
          formatDate(value, { displayFormat: "shortMonth" }),
      },
      {
        title: "Action",
        dataIndex: "iuid",
        render: (_: unknown, record: IInspectionListItem) => {
          const action = getActionForInspection(record);
          return (
            <Button
              label={action.label}
              className={`btn btn-${action.variant} btn-sm`}
              onClick={() => handleRowClick(record)}
              icon={<Icon name="bx-right-arrow-alt" />}
            />
          );
        },
      },
    ],
    [handleRowClick]
  );

  return (
    <div className="page-container">
      <div className="page">
        <PageHeader
          title="Inspections"
          breadcrumbItems={[
            {
              title: "Dashboard",
              href: `/tenants/${cuid}/${uid}/dashboard`,
            },
            { title: "Inspections" },
          ]}
        />

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table<IInspectionListItem>
                columns={columns}
                dataSource={inspections}
                loading={isLoading}
                rowKey="iuid"
                tableVariant="alt-2"
                showRowNumbers
                withHeader
                searchOpts={{
                  isVisible: true,
                  value: searchQuery,
                  placeholder: "Search by property...",
                  onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                    handleSearch(e.target.value),
                }}
                emptyText={
                  <EmptyState
                    icon={{ name: "bx-search-alt", variant: "boxicon" }}
                    title="No Inspections"
                    description="No inspections have been scheduled for your units yet."
                  />
                }
                pagination={{
                  current: pagination?.page || 1,
                  pageSize: pagination?.limit || 10,
                  total: totalCount,
                  onChange: handlePageChange,
                }}
                antTableProps={{
                  onRow: (record) => ({
                    onClick: () => handleRowClick(record),
                    style: { cursor: "pointer" },
                  }),
                }}
              />
            </Panel>
          </PanelsWrapper>
        </div>
      </div>
    </div>
  );
}
