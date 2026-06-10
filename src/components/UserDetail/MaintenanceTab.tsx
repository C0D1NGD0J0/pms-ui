import React from "react";
import Link from "next/link";
import { RawMRListItem } from "@services/maintenance";
import { TableColumn, Table } from "@components/Table";

interface MaintenanceTabProps {
  cuid: string;
  items: RawMRListItem[];
  isLoading?: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "hsl(39, 73%, 49%)",
  open: "hsl(210, 80%, 50%)",
  assigned: "hsl(270, 60%, 50%)",
  in_progress: "hsl(25, 85%, 50%)",
  completed: "hsl(130, 100%, 37%)",
  cancelled: "hsl(0, 0%, 55%)",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "hsl(130, 100%, 37%)",
  medium: "hsl(39, 73%, 49%)",
  high: "hsl(25, 85%, 50%)",
  urgent: "hsl(0, 70%, 50%)",
};

export const MaintenanceTab: React.FC<MaintenanceTabProps> = ({
  cuid,
  items,
  isLoading,
}) => {
  const columns: TableColumn<RawMRListItem>[] = [
    {
      title: "Title",
      dataIndex: "title",
      render: (value: string, row: RawMRListItem) => (
        <Link
          href={`/service_requests/${cuid}/${row.mruid}`}
          style={{ color: "hsl(194, 66%, 24%)", fontWeight: 600 }}
        >
          {value}
        </Link>
      ),
    },
    {
      title: "Property",
      dataIndex: "propertyId",
      render: (value: RawMRListItem["propertyId"]) =>
        value?.address?.fullAddress ?? value?.title ?? "—",
    },
    {
      title: "Category",
      dataIndex: "category",
      render: (value: string) =>
        value
          ? value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ")
          : "—",
    },
    {
      title: "Priority",
      dataIndex: "priority",
      render: (value: string) => (
        <span
          style={{
            color: PRIORITY_COLORS[value] ?? "inherit",
            fontWeight: 600,
          }}
        >
          {value ? value.charAt(0).toUpperCase() + value.slice(1) : "—"}
        </span>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (value: string) => (
        <span
          style={{ color: STATUS_COLORS[value] ?? "inherit", fontWeight: 600 }}
        >
          {value
            ? value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ")
            : "—"}
        </span>
      ),
    },
    {
      title: "Date",
      dataIndex: "createdAt",
      render: (value: string) =>
        value
          ? new Date(value).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })
          : "—",
    },
  ];

  return (
    <div className="maintenance-tab">
      <h3 style={{ marginBottom: "1.5rem", color: "hsl(194, 66%, 24%)" }}>
        Maintenance Requests
      </h3>
      <Table<RawMRListItem>
        columns={columns}
        dataSource={items}
        rowKey="mruid"
        loading={isLoading}
        pagination={{ pageSize: 10 }}
      />
    </div>
  );
};
