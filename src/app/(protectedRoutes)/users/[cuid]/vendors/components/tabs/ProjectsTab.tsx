import { StatusBadge } from "@components/Badge";
import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatDate } from "@utils/dateFormatter";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency } from "@utils/currencyMapper";
import { PanelsWrapper, Panel } from "@components/Panel";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import type { RawMRListItem } from "@services/maintenance";
import { SRSnapshotModal } from "@components/ServiceRequest";
import type { SRSnapshotData } from "@components/ServiceRequest";
import type { StatusBadgeProps } from "@components/Badge/StatusBadge";

const STATUS_MAP: Record<
  string,
  { status: StatusBadgeProps["status"]; label: string }
> = {
  completed: { status: "completed", label: "Completed" },
  in_progress: { status: "in-progress", label: "In Progress" },
  assigned: { status: "active", label: "Assigned" },
  pending: { status: "warning", label: "Pending" },
  awaiting_invoice: { status: "warning", label: "Awaiting Invoice" },
  open: { status: "active", label: "Open" },
  cancelled: { status: "inactive", label: "Cancelled" },
};

interface ProjectRow {
  mruid: string;
  title: string;
  property: string;
  date: string;
  status: string;
  amount: string;
  cuid: string;
  category?: string;
  priority?: string;
}

interface VendorProjectsTabProps {
  cuid: string;
  uid: string;
  vendorName?: string;
  /** Pre-fetched jobs — when provided the hook query is skipped */
  jobs?: RawMRListItem[];
}

export const ProjectsTab: React.FC<VendorProjectsTabProps> = ({
  cuid,
  uid,
  vendorName,
  jobs: jobsProp,
}) => {
  const [snapshot, setSnapshot] = useState<SRSnapshotData | null>(null);

  const { data } = useQuery({
    enabled: !!cuid && !!uid && !jobsProp,
    queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, { vendorUid: uid }),
    queryFn: () =>
      maintenanceService.listRequests(cuid, { vendorUid: uid, limit: 100 }),
  });

  const jobs = jobsProp ?? data?.data?.items ?? [];
  const rows = useMemo<ProjectRow[]>(
    () =>
      jobs.map((job) => ({
        mruid: job.mruid,
        title: job.title,
        property:
          job.propertyId?.address?.fullAddress ?? job.propertyId?.title ?? "—",
        date: job.scheduledDate
          ? formatDate(job.scheduledDate, { displayFormat: "shortMonth" })
          : formatDate(job.createdAt, { displayFormat: "shortMonth" }),
        status: job.status,
        amount: job.invoice?.amountInCents
          ? formatCurrency(job.invoice.amountInCents)
          : "—",
        cuid,
        category: job.category,
        priority: job.priority,
      })),
    [jobs, cuid]
  );

  const openSnapshot = (row: ProjectRow) => {
    setSnapshot({
      mruid: row.mruid,
      cuid: row.cuid,
      title: row.title,
      status: row.status,
      category: row.category,
      priority: row.priority,
      property: row.property,
      vendor: vendorName,
      date: row.date,
      amount: row.amount !== "—" ? row.amount : undefined,
    });
  };

  const columns: TableColumn<ProjectRow>[] = [
    {
      title: "Project",
      dataIndex: "title",
      render: (title: string) => <strong>{title}</strong>,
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
      render: (status: string) => {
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
    <>
      <PanelsWrapper>
        <Panel variant="alt-2">
          <Table
            columns={columns}
            dataSource={rows}
            rowKey="mruid"
            withHeader
            headerTitle="Project History"
            tableVariant="alt-2"
            emptyText="No projects have been assigned yet."
            pagination={false}
            antTableProps={{
              onRow: (row) => ({
                onClick: () => openSnapshot(row),
                style: { cursor: "pointer" },
              }),
            }}
          />
        </Panel>
      </PanelsWrapper>

      <SRSnapshotModal
        isOpen={!!snapshot}
        onClose={() => setSnapshot(null)}
        snapshot={snapshot}
      />
    </>
  );
};

ProjectsTab.displayName = "ProjectsTab";
