import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { InfoGrid } from "@components/InfoGrid";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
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
  MRWorkOrderStatus,
  MRWorkOrder,
} from "@interfaces/maintenanceRequest.interface";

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
                <button
                  className="btn-icon"
                  onClick={handleClose}
                  title="Close"
                  type="button"
                  disabled={isReviewing}
                >
                  <Icon name="bx-x" />
                </button>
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
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Qty</th>
                      <th>Unit Price</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workOrder.lineItems!.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.description}</td>
                        <td>{item.quantity}</td>
                        <td>
                          {formatCurrency(item.unitPriceInCents, currency)}
                        </td>
                        <td>{formatCurrency(item.amountInCents, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={3}>
                        <strong>Estimated Total</strong>
                      </td>
                      <td>
                        <strong>
                          {formatCurrency(
                            workOrder.estimatedCostInCents,
                            currency
                          )}
                        </strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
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
