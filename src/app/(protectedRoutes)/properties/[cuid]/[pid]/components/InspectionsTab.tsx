import Link from "next/link";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { TableColumn, Table } from "@components/Table";
import {
  InspectionStatus,
  IInspection,
} from "@interfaces/inspection.interface";
import {
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUS_BADGE,
  INSPECTION_TYPE_LABELS,
  getInspectorName,
} from "@components/Inspection";

import { usePropertyData } from "../../hooks";

interface InspectionsTabProps {
  cuid: string;
  pid: string;
}

export function InspectionsTab({ cuid, pid }: InspectionsTabProps) {
  const { data, isFetching } = usePropertyData(pid, ["inspections"]);

  const inspections = (data?.inspectionHistory ||
    []) as unknown as IInspection[];

  if (isFetching && inspections.length === 0) {
    return <Loading size="bar" />;
  }

  if (inspections.length === 0) {
    return (
      <EmptyState
        type="info"
        title="No Inspections"
        description="No inspections have been scheduled for this property yet."
      />
    );
  }

  const columns: TableColumn<IInspection>[] = [
    {
      title: "ID",
      dataIndex: "iuid",
      render: (_, insp) => (
        <Link href={`/inspections/${cuid}/${insp.iuid}`} className="table-link">
          INS-{insp.iuid}
        </Link>
      ),
    },
    {
      title: "Type",
      dataIndex: "type",
      render: (_, insp) => INSPECTION_TYPE_LABELS[insp.type] ?? insp.type,
    },
    {
      title: "Scheduled",
      dataIndex: "scheduledDate",
      render: (_, insp) =>
        insp.scheduledDate
          ? formatDate(insp.scheduledDate, { displayFormat: "shortMonth" })
          : "—",
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (_, insp) => {
        const status = insp.status as InspectionStatus;
        return (
          <StatusBadge status={INSPECTION_STATUS_BADGE[status] ?? "inactive"}>
            {INSPECTION_STATUS_LABELS[status] ?? insp.status}
          </StatusBadge>
        );
      },
    },
    {
      title: "Inspector",
      dataIndex: "inspector",
      render: (_, insp) => getInspectorName(insp),
    },
  ];

  return (
    <div className="info-grid">
      <Table
        columns={columns}
        dataSource={inspections}
        rowKey="iuid"
        tableVariant="alt-2"
        pagination={false}
      />
    </div>
  );
}
