import React from "react";
import { StatusBadge } from "@components/Badge";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { VendorDetailResponse } from "@interfaces/user.interface";
import type { StatusBadgeProps } from "@components/Badge/StatusBadge";

const STATUS_MAP: Record<
  string,
  { status: StatusBadgeProps["status"]; label: string }
> = {
  completed: { status: "completed", label: "Completed" },
  "in-progress": { status: "in-progress", label: "In Progress" },
  available: { status: "active", label: "Available" },
};

interface ProjectData {
  id: string;
  project: string;
  property: string;
  date: string;
  status: "completed" | "in-progress" | "available";
  amount: string;
}

interface VendorProjectsTabProps {
  vendor: VendorDetailResponse;
}

export const ProjectsTab: React.FC<VendorProjectsTabProps> = ({ vendor }) => {
  const projectData: ProjectData[] =
    vendor.tasks && vendor.tasks.length > 0
      ? vendor.tasks.slice(0, 5).map((task: any, index: number) => ({
          id: `project-${index}`,
          project: task.title || `Project ${index + 1}`,
          property: task.property || "Various Properties",
          date: task.date || "Recent",
          status: task.status === "completed" ? "completed" : "in-progress",
          amount: task.amount || "N/A",
        }))
      : [];

  const projectColumns: TableColumn<ProjectData>[] = [
    {
      title: "Project",
      dataIndex: "project",
      render: (project: string) => <strong>{project}</strong>,
    },
    {
      title: "Property",
      dataIndex: "property",
    },
    {
      title: "Date",
      dataIndex: "date",
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (status: ProjectData["status"]) => {
        const config = STATUS_MAP[status] ?? {
          status: "inactive" as const,
          label: status,
        };
        return <StatusBadge status={config.status}>{config.label}</StatusBadge>;
      },
    },
    {
      title: "Amount",
      dataIndex: "amount",
      render: (amount: string) => <span className="price">{amount}</span>,
    },
  ];

  return (
    <PanelsWrapper>
      <Panel variant="alt-2">
        <Table
          columns={projectColumns}
          dataSource={projectData}
          rowKey="id"
          withHeader
          headerTitle="Project History"
          tableVariant="alt-2"
          emptyText="No projects have been assigned yet."
          pagination={false}
        />
      </Panel>
    </PanelsWrapper>
  );
};

ProjectsTab.displayName = "ProjectsTab";
