import Link from "next/link";
import React, { useMemo } from "react";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { TableColumn, Table } from "@components/Table";
import { MR_STATUS_BADGE_MAP } from "@utils/statusMaps";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PageHeader } from "@components/PageElements/Header";
import type { MRStatus } from "@interfaces/maintenanceRequest.interface";

import type { AssignmentRow } from "../hooks/useVendorJobsLogic";
import { useVendorJobsLogic } from "../hooks/useVendorJobsLogic";

interface VendorJobsViewProps {
  cuid: string;
  uid: string;
}

export function VendorJobsView({ cuid, uid }: VendorJobsViewProps) {
  const { rows, isLoading } = useVendorJobsLogic(cuid, uid);

  const columns: TableColumn<AssignmentRow>[] = useMemo(
    () => [
      {
        title: "Technician",
        dataIndex: "technicianName",
        render: (_: string, row: AssignmentRow) =>
          row.technicianName ? (
            <div>
              <div>{row.technicianName}</div>
              {row.technicianEmail && (
                <div className="text-muted" style={{ fontSize: "1.2rem" }}>
                  {row.technicianEmail}
                </div>
              )}
            </div>
          ) : (
            <StatusBadge status="inactive">Unassigned</StatusBadge>
          ),
      },
      {
        title: "Property",
        dataIndex: "propertyAddress",
      },
      {
        title: "Job",
        dataIndex: "title",
        render: (value: string, row: AssignmentRow) => (
          <Link
            href={`/vendors/${row.cuid}/${uid}/service-requests/${row.mruid}`}
          >
            {value}
          </Link>
        ),
      },
      {
        title: "Status",
        dataIndex: "status",
        render: (value: string) => (
          <StatusBadge
            status={MR_STATUS_BADGE_MAP[value as MRStatus] ?? "inactive"}
          >
            {value}
          </StatusBadge>
        ),
      },
    ],
    [uid]
  );

  if (isLoading) {
    return <Loading description="Loading assignments..." size="regular" />;
  }

  return (
    <div className="page vendor-portal-jobs">
      <PageHeader
        title="Team Assignments"
        subtitle="Current job assignments by technician"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table<AssignmentRow>
              columns={columns}
              dataSource={rows}
              loading={isLoading}
              rowKey="mruid"
              withHeader
              headerTitle="Active Jobs"
              showRowNumbers
              emptyText="No jobs assigned"
            />
          </Panel>
        </PanelsWrapper>
      </div>
    </div>
  );
}
