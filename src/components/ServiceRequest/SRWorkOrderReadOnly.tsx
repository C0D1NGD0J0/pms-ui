import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Table as AntTable } from "antd";
import { InfoGrid } from "@components/InfoGrid";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { WO_STATUS_BADGE, WO_STATUS_LABEL } from "@utils/statusMaps";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
} from "@components/FormElements";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  MRWorkOrderLineItem,
  MRWorkOrderStatus,
  MRWorkOrder,
} from "@interfaces/maintenanceRequest.interface";

type LineItemRow = MRWorkOrderLineItem & { rowKey: string };

const getLineItemColumns = (currency?: string): TableColumn<LineItemRow>[] => [
  { title: "Description", dataIndex: "description" },
  { title: "Qty", dataIndex: "quantity" },
  {
    title: "Unit Price",
    dataIndex: "unitPriceInCents",
    render: (_value, item) => formatCurrency(item.unitPriceInCents, currency),
  },
  {
    title: "Amount",
    dataIndex: "amountInCents",
    render: (_value, item) => formatCurrency(item.amountInCents, currency),
  },
];

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

function getScopeText(scope: string | { text: string; html?: string }): string {
  return typeof scope === "object" ? scope.text : scope;
}

export interface SRWorkOrderReadOnlyProps {
  workOrder: MRWorkOrder;
  /** The request's currency (work orders don't store one) */
  currency?: string;
  children?: React.ReactNode;
  /** When provided, renders a close × button in the panel header */
  onClose?: () => void;
  /** PM only: show approve / reject actions */
  canReview?: boolean;
  onApprove?: () => Promise<unknown> | void;
  onReject?: (reason: string) => Promise<unknown> | void;
  isReviewing?: boolean;
}

export function SRWorkOrderReadOnly({
  workOrder,
  currency,
  children,
  onClose,
  canReview = false,
  onApprove,
  onReject,
  isReviewing = false,
}: SRWorkOrderReadOnlyProps) {
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const handleReject = async () => {
    if (rejectReason.trim() && onReject) {
      await onReject(rejectReason.trim());
      setRejectReason("");
      setShowRejectForm(false);
    }
  };

  const handleClose = () => {
    setShowRejectForm(false);
    setRejectReason("");
    onClose?.();
  };

  const showActions = canReview && workOrder.status === "pending_review";

  return (
    <PanelsWrapper>
      <Panel variant="alt-2" expandable>
        <PanelHeader
          headerTitleComponent={
            <div className="mr-panel-header-row">
              <h4>Work Order</h4>
              <StatusBadge
                status={WO_STATUS_BADGE[workOrder.status as MRWorkOrderStatus]}
              >
                {WO_STATUS_LABEL[workOrder.status as MRWorkOrderStatus]}
              </StatusBadge>
              {onClose && (
                <Button
                  variant="plain"
                  className="btn-icon"
                  onClick={handleClose}
                  title="Close"
                  type="button"
                  disabled={isReviewing}
                >
                  <Icon name="bx-x" />
                </Button>
              )}
            </div>
          }
        />
        <PanelContent>
          <div className="mr-panel-body">
            <div className="mr-wo-scope">
              <p className="mr-wo-scope__label">Scope of Work</p>
              <p className="mr-wo-scope__text">
                {getScopeText(workOrder.scope)}
              </p>
            </div>
            <InfoGrid
              items={[
                ...(workOrder.estimatedCostInCents != null
                  ? [
                      {
                        label: "Estimated Cost",
                        value: formatCurrency(
                          workOrder.estimatedCostInCents,
                          currency
                        ),
                        highlight: true,
                      },
                    ]
                  : []),
                {
                  label: "Submitted",
                  value: fmtDate(workOrder.submittedAt),
                },
                ...(workOrder.reviewedAt
                  ? [
                      {
                        label: "Reviewed",
                        value: fmtDate(workOrder.reviewedAt),
                      },
                    ]
                  : []),
              ]}
            />
            {workOrder.notes && (
              <p className="mr-invoice-note">{workOrder.notes}</p>
            )}
            {workOrder.rejectionReason && (
              <div className="mr-completion-note mr-completion-note--warning">
                <p>
                  <strong>Rejection reason:</strong> {workOrder.rejectionReason}
                </p>
              </div>
            )}
            {(workOrder.lineItems?.length ?? 0) > 0 && (
              <Table<LineItemRow>
                tableVariant="alt-2"
                rowKey="rowKey"
                pagination={false}
                columns={getLineItemColumns(currency)}
                dataSource={workOrder.lineItems!.map((item, idx) => ({
                  ...item,
                  rowKey: `wo-line-${idx}`,
                }))}
                antTableProps={{
                  summary: () => (
                    <AntTable.Summary.Row>
                      <AntTable.Summary.Cell index={0} colSpan={3}>
                        <strong>Estimated Total</strong>
                      </AntTable.Summary.Cell>
                      <AntTable.Summary.Cell index={3}>
                        <strong>
                          {formatCurrency(
                            workOrder.estimatedCostInCents,
                            currency
                          )}
                        </strong>
                      </AntTable.Summary.Cell>
                    </AntTable.Summary.Row>
                  ),
                }}
              />
            )}
            {children}

            {showRejectForm && (
              <FormField>
                <FormLabel
                  htmlFor="wo-reject-reason"
                  label="Rejection Reason"
                  required
                />
                <TextArea
                  id="wo-reject-reason"
                  name="wo-reject-reason"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Explain why this work order is being rejected…"
                  rows={3}
                  disabled={isReviewing}
                />
              </FormField>
            )}

            {(showActions || showRejectForm) && (
              <div className="mr-panel-actions">
                {showActions && !showRejectForm && (
                  <>
                    <Button
                      label="Reject"
                      className="btn btn-outline-danger"
                      icon={<Icon name="bx-x" />}
                      onClick={() => setShowRejectForm(true)}
                      disabled={isReviewing}
                    />
                    <Button
                      label={isReviewing ? "Approving…" : "Approve"}
                      className="btn btn-primary"
                      icon={<Icon name="bx-check" />}
                      onClick={onApprove}
                      loading={isReviewing}
                      disabled={isReviewing}
                    />
                  </>
                )}
                {showRejectForm && (
                  <>
                    <Button
                      label="Cancel"
                      className="btn btn-default"
                      onClick={() => {
                        setShowRejectForm(false);
                        setRejectReason("");
                      }}
                      disabled={isReviewing}
                    />
                    <Button
                      label={isReviewing ? "Rejecting…" : "Confirm Rejection"}
                      className="btn btn-danger"
                      icon={<Icon name="bx-x" />}
                      onClick={handleReject}
                      loading={isReviewing}
                      disabled={!rejectReason.trim() || isReviewing}
                    />
                  </>
                )}
              </div>
            )}
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
}
