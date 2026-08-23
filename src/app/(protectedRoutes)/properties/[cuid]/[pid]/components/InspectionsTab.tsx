import Link from "next/link";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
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

  return (
    <div className="info-grid">
      <table className="table-alt-2">
        <thead>
          <tr>
            <th>ID</th>
            <th>Type</th>
            <th>Scheduled</th>
            <th>Status</th>
            <th>Inspector</th>
          </tr>
        </thead>
        <tbody>
          {inspections.map((insp) => {
            const status = insp.status as InspectionStatus;
            const badgeStatus = INSPECTION_STATUS_BADGE[status] ?? "inactive";
            const statusLabel = INSPECTION_STATUS_LABELS[status] ?? insp.status;
            const typeLabel = INSPECTION_TYPE_LABELS[insp.type] ?? insp.type;

            return (
              <tr key={insp.iuid}>
                <td>
                  <Link
                    href={`/inspections/${cuid}/${insp.iuid}`}
                    className="table-link"
                  >
                    INS-{insp.iuid}
                  </Link>
                </td>
                <td>{typeLabel}</td>
                <td>
                  {insp.scheduledDate
                    ? formatDate(insp.scheduledDate, {
                        displayFormat: "shortMonth",
                      })
                    : "—"}
                </td>
                <td>
                  <StatusBadge status={badgeStatus}>{statusLabel}</StatusBadge>
                </td>
                <td>{getInspectorName(insp)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
