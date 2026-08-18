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
  InspectionStatus,
  InspectionType,
} from "@interfaces/inspection.interface";
import {
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUS_BADGE,
  INSPECTION_TYPE_LABELS,
  INSPECTION_TYPE_BADGE,
} from "@components/Inspection";

import { getActionForInspection } from "../hooks";

interface PropertyGroup {
  key: string;
  propertyName: string;
  inspections: IInspectionListItem[];
  counts: Partial<Record<InspectionStatus, number>>;
  total: number;
}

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
  const grouped = useMemo<PropertyGroup[]>(() => {
    const map = new Map<string, PropertyGroup>();
    for (const item of inspections) {
      const key = item.propertyName || "Unknown Property";
      if (!map.has(key)) {
        map.set(key, {
          key,
          propertyName: key,
          inspections: [],
          counts: {},
          total: 0,
        });
      }
      const group = map.get(key)!;
      group.inspections.push(item);
      group.counts[item.status] = (group.counts[item.status] ?? 0) + 1;
      group.total++;
    }
    return Array.from(map.values());
  }, [inspections]);

  const groupColumns = useMemo<TableColumn<PropertyGroup>[]>(
    () => [
      {
        title: "Property",
        dataIndex: "propertyName",
        render: (value: string) => (
          <span className="sr-property-group-name">{value}</span>
        ),
      },
      {
        title: "Inspections",
        dataIndex: "total",
        width: 120,
        render: (value: number) => (
          <span className="sr-group-count">
            {value} {value === 1 ? "inspection" : "inspections"}
          </span>
        ),
      },
      {
        title: "Status Summary",
        dataIndex: "counts",
        render: (counts: Partial<Record<InspectionStatus, number>>) => (
          <div className="sr-group-status-pills">
            {(Object.entries(counts) as [InspectionStatus, number][]).map(
              ([status, count]) => (
                <StatusBadge
                  key={status}
                  status={INSPECTION_STATUS_BADGE[status] ?? "inactive"}
                >
                  {count} {INSPECTION_STATUS_LABELS[status] ?? status}
                </StatusBadge>
              )
            )}
          </div>
        ),
      },
    ],
    []
  );

  const subColumns = useMemo<TableColumn<IInspectionListItem>[]>(
    () => [
      {
        title: "Unit",
        dataIndex: "unitNumber",
        render: (value: string | null) => (value ? `Unit ${value}` : "—"),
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
              <Table<PropertyGroup>
                columns={groupColumns}
                dataSource={grouped}
                loading={isLoading}
                rowKey="key"
                tableVariant="alt-2"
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
                expandable={{
                  expandedRowRender: (group) => (
                    <Table<IInspectionListItem>
                      columns={subColumns}
                      dataSource={group.inspections}
                      rowKey="iuid"
                      tableVariant="alt-2"
                      pagination={false}
                      antTableProps={{
                        onRow: (record) => ({
                          onClick: () => handleRowClick(record),
                          style: { cursor: "pointer" },
                        }),
                      }}
                    />
                  ),
                  defaultExpandAllRows: grouped.length === 1,
                  rowExpandable: (group) => group.inspections.length > 0,
                }}
              />
            </Panel>
          </PanelsWrapper>
        </div>
      </div>
    </div>
  );
}
