import Icon from "@components/Icon";
import React, { useMemo } from "react";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { WO_STATUS_BADGE, WO_STATUS_LABEL } from "@utils/statusMaps";
import type {
  MaintenanceRequest,
  MRWorkOrderStatus,
  MRWorkOrder,
} from "@interfaces/maintenanceRequest.interface";

export interface WorkOrderRow extends MRWorkOrder {
  index: number;
  isCurrent: boolean;
}

interface SRWorkOrderTableProps {
  request: MaintenanceRequest;
  onView: (wo: WorkOrderRow) => void;
}

export function SRWorkOrderTable({ request, onView }: SRWorkOrderTableProps) {
  const rows = useMemo<WorkOrderRow[]>(() => {
    const items: WorkOrderRow[] = [];

    if (request.workOrderHistory?.length) {
      request.workOrderHistory.forEach((wo, idx) => {
        items.push({ ...wo, index: idx, isCurrent: false });
      });
    }

    if (request.workOrder) {
      items.push({
        ...request.workOrder,
        index: items.length,
        isCurrent: true,
      });
    }

    return items.sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  }, [request.workOrder, request.workOrderHistory]);

  if (rows.length === 0) return null;

  const columns: TableColumn<WorkOrderRow>[] = [
    {
      title: "#",
      dataIndex: "index",
      render: (_: number, __: WorkOrderRow, idx?: number) => (
        <span>{(idx ?? 0) + 1}</span>
      ),
    },
    {
      title: "Submitted",
      dataIndex: "submittedAt",
      render: (value: string) =>
        formatDate(value, { displayFormat: "shortMonth" }),
    },
    {
      title: "Estimated Cost",
      dataIndex: "estimatedCostInCents",
      render: (value: number) =>
        formatCurrency(value, request.currency ?? undefined),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (value: MRWorkOrderStatus) => (
        <StatusBadge status={WO_STATUS_BADGE[value]}>
          {WO_STATUS_LABEL[value]}
        </StatusBadge>
      ),
    },
    {
      title: "Action",
      dataIndex: "isCurrent",
      render: (_: boolean, record: WorkOrderRow) => (
        <Icon name="bx-show" size="2rem" onClick={() => onView(record)} />
      ),
    },
  ];

  return (
    <PanelsWrapper>
      <Panel variant="alt-2">
        <Table<WorkOrderRow>
          columns={columns}
          dataSource={rows}
          rowKey="submittedAt"
          withHeader
          headerTitle={`Work Orders (${rows.length})`}
          showRowNumbers={false}
          pagination={false}
          tableVariant="alt-2"
          emptyText={
            <EmptyState
              icon={{ name: "bx-task", variant: "boxicon" }}
              title="No work orders submitted"
              description="Work order estimates from vendors will appear here."
            />
          }
        />
      </Panel>
    </PanelsWrapper>
  );
}
