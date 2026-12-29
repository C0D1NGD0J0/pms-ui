"use client";

import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { formatDate } from "@utils/index";
import { Loading } from "@components/Loading";
import { TableColumn, Table } from "@components/Table";
import { FormInput, Button } from "@components/FormElements";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import { useMaintenanceRequests } from "@hooks/useMaintenanceRequests";
import { MR_STATUS_BADGE_MAP, MR_STATUS_LABEL } from "@utils/statusMaps";
import type {
  MaintenanceListItem,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

interface MaintenanceTabProps {
  cuid: string;
  uid: string;
}

export const MaintenanceTab: React.FC<MaintenanceTabProps> = ({
  cuid,
  uid,
}) => {
  const {
    requests,
    stats,
    isLoading,
    statusFilter,
    handleStatusFilter,
    searchQuery,
    handleSearch,
  } = useMaintenanceRequests(cuid, { tenantId: uid });

  const maintenanceColumns: TableColumn<MaintenanceListItem>[] = [
    {
      title: "Ref #",
      dataIndex: "mruid",
      render: (value: string) => <span className="sr-ref-chip">{value}</span>,
    },
    {
      title: "Title",
      dataIndex: "title",
      render: (value: string) => (
        <span className="table-primary-text">{value}</span>
      ),
    },
    {
      title: "Priority",
      dataIndex: "priority",
      render: (value: MRPriority) => {
        const label = value.charAt(0).toUpperCase() + value.slice(1);
        return <PriorityBadge priority={value}>{label}</PriorityBadge>;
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
      title: "Property",
      dataIndex: "propertyAddress",
      render: (value: string) => (
        <span className="table-secondary-text">{value}</span>
      ),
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
      key: "actions",
      render: (_: string, record: MaintenanceListItem) => (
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
  ];

  const maintenanceMetrics = [
    { label: "Total Requests", value: stats?.total ?? 0 },
    { label: "Completed", value: stats?.completed ?? 0 },
    { label: "In Progress", value: stats?.inProgress ?? 0 },
    { label: "Pending", value: stats?.pending ?? 0 },
  ];

  if (isLoading) {
    return (
      <Loading description="Loading maintenance requests..." size="regular" />
    );
  }

  return (
    <div className="user-detail-tab">
      <h3 className="detail-section-title">Maintenance Overview</h3>
      <div className="metrics-grid">
        {maintenanceMetrics.map((metric, index) => (
          <div key={index} className="metric-card">
            <span className="metric-value">{metric.value}</span>
            <span className="metric-label">{metric.label}</span>
          </div>
        ))}
      </div>

      <h3 className="detail-section-title">Maintenance Requests</h3>

      <div className="table-filter-row">
        <FormInput
          name="search"
          className="form-input--sm"
          placeholder="Search requests..."
          value={searchQuery}
          onChange={handleSearch}
        />
        {["", "pending", "in_progress", "completed"].map((s) => (
          <Button
            key={s}
            className={`btn-sm ${statusFilter === s ? "btn-primary" : "btn-default"}`}
            onClick={() => handleStatusFilter(s)}
            label={s === "" ? "All" : (MR_STATUS_LABEL[s as MRStatus] ?? s)}
          />
        ))}
      </div>

      {requests.length > 0 ? (
        <Table
          columns={maintenanceColumns}
          dataSource={requests}
          rowKey="mruid"
          pagination={false}
          tableVariant="default"
        />
      ) : (
        <div className="detail-empty-state">
          <Icon name="bx-wrench" />
          <p>No maintenance requests</p>
        </div>
      )}
    </div>
  );
};

MaintenanceTab.displayName = "MaintenanceTab";
