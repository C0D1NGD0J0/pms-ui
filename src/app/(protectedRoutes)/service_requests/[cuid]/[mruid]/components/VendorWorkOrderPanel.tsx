import { useState } from "react";
import { Icon } from "@components/Icon";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { WO_STATUS_BADGE, WO_STATUS_LABEL } from "@utils/statusMaps";
import { PanelContent, PanelHeader, Panel } from "@components/Panel";
import {
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Button,
} from "@components/FormElements";
import type {
  SubmitWorkOrderPayload,
  MaintenanceRequest,
} from "@interfaces/maintenanceRequest.interface";

interface WOLineItem {
  description: string;
  quantity: string;
  unitPrice: string;
}

function getScopeText(scope: string | { text: string; html?: string }): string {
  return typeof scope === "object" ? scope.text : scope;
}

interface VendorWorkOrderPanelProps {
  workOrder: MaintenanceRequest["workOrder"];
  onSubmit: (p: SubmitWorkOrderPayload) => void;
}

export function VendorWorkOrderPanel({
  workOrder,
  onSubmit,
}: VendorWorkOrderPanelProps) {
  const [scope, setScope] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [notes, setNotes] = useState("");
  const [lineItems, setLineItems] = useState<WOLineItem[]>([
    { description: "", quantity: "1", unitPrice: "" },
  ]);

  const scopeValid = scope.trim().length >= 10;
  const costValid = parseFloat(estimatedCost) > 0;

  const addLineItem = () =>
    setLineItems((prev) => [
      ...prev,
      { description: "", quantity: "1", unitPrice: "" },
    ]);

  const removeLineItem = (idx: number) =>
    setLineItems((prev) => prev.filter((_, i) => i !== idx));

  const updateLineItem = (
    idx: number,
    field: keyof WOLineItem,
    value: string
  ) =>
    setLineItems((prev) =>
      prev.map((item, i) => (i !== idx ? item : { ...item, [field]: value }))
    );

  const handleSubmit = () => {
    if (!scopeValid || !costValid) return;
    onSubmit({
      scope: scope.trim(),
      estimatedCostInCents: Math.round(parseFloat(estimatedCost) * 100),
      notes: notes.trim() || undefined,
      lineItems: lineItems
        .filter((l) => l.description)
        .map((l) => {
          const qty = Math.max(1, parseInt(l.quantity) || 1);
          const unitPriceInCents = Math.round(
            parseFloat(l.unitPrice || "0") * 100
          );
          return {
            description: l.description,
            quantity: qty,
            unitPriceInCents,
            amountInCents: qty * unitPriceInCents,
          };
        }),
    });
    setScope("");
    setEstimatedCost("");
    setNotes("");
    setLineItems([{ description: "", quantity: "1", unitPrice: "" }]);
  };

  if (workOrder && workOrder.status !== "rejected") {
    return (
      <Panel variant="alt-2">
        <PanelHeader
          headerTitleComponent={
            <div className="mr-panel-header-row">
              <h4>Work Order</h4>
              <StatusBadge status={WO_STATUS_BADGE[workOrder.status]}>
                {WO_STATUS_LABEL[workOrder.status]}
              </StatusBadge>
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
            <div className="info-grid">
              <div className="info-row">
                <span className="info-label">Estimated Cost</span>
                <span className="info-value info-value--highlight">
                  {formatCurrency(workOrder.estimatedCostInCents)}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Submitted</span>
                <span className="info-value">
                  {formatDate(workOrder.submittedAt, {
                    displayFormat: "shortMonth",
                  })}
                </span>
              </div>
              {workOrder.reviewedAt && (
                <div className="info-row">
                  <span className="info-label">Reviewed</span>
                  <span className="info-value">
                    {formatDate(workOrder.reviewedAt, {
                      displayFormat: "shortMonth",
                    })}
                  </span>
                </div>
              )}
            </div>
            {workOrder.notes && (
              <p className="mr-invoice-note">{workOrder.notes}</p>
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
                        <td>{formatCurrency(item.unitPriceInCents)}</td>
                        <td>{formatCurrency(item.amountInCents)}</td>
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
                          {formatCurrency(workOrder.estimatedCostInCents)}
                        </strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
            {workOrder.status === "pending_review" && (
              <p className="mr-modal-info">
                <Icon name="bx-info-circle" /> Your work order is awaiting
                PM review. You will be able to accept the assignment once it is
                approved.
              </p>
            )}
          </div>
        </PanelContent>
      </Panel>
    );
  }

  const isResubmit = workOrder?.status === "rejected";
  return (
    <Panel variant="alt-2">
      <PanelHeader
        header={{ title: isResubmit ? "Resubmit Work Order" : "Work Order" }}
      />
      <PanelContent>
        <div className="mr-panel-body">
          {isResubmit && workOrder?.rejectionReason && (
            <div className="mr-completion-note mr-completion-note--warning">
              <p>
                <strong>Rejection reason:</strong> {workOrder.rejectionReason}
              </p>
            </div>
          )}
          {!isResubmit && (
            <p className="mr-modal-info">
              Optionally submit a work order for PM approval before accepting
              this assignment. Include scope, estimated cost, and any line
              items.
            </p>
          )}
          <FormField>
            <FormLabel htmlFor="wo-scope" label="Scope of Work" required />
            <TextArea
              id="wo-scope"
              name="wo-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              placeholder="Describe the work to be performed, materials needed, and estimated time…"
              rows={5}
              className={scope.length > 0 && !scopeValid ? "input-error" : ""}
            />
            {scope.length > 0 && !scopeValid && (
              <span className="sr-field-error">
                Scope must be at least 10 characters
              </span>
            )}
          </FormField>
          <FormField>
            <FormLabel htmlFor="wo-cost" label="Estimated Cost ($)" required />
            <FormInput
              id="wo-cost"
              name="wo-cost"
              type="text"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              placeholder="0.00"
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="wo-notes" label="Additional Notes (optional)" />
            <TextArea
              id="wo-notes"
              name="wo-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any scheduling notes, access requirements, etc."
              rows={3}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="wo-lines" label="Line Items (optional)" />
            {lineItems.map((item, idx) => (
              <div key={idx} className="mr-line-item-row">
                <FormInput
                  id={`wo-line-desc-${idx}`}
                  name={`wo-line-desc-${idx}`}
                  type="text"
                  value={item.description}
                  onChange={(e) =>
                    updateLineItem(idx, "description", e.target.value)
                  }
                  placeholder="Description"
                />
                <FormInput
                  id={`wo-line-qty-${idx}`}
                  name={`wo-line-qty-${idx}`}
                  type="text"
                  value={item.quantity}
                  onChange={(e) =>
                    updateLineItem(idx, "quantity", e.target.value)
                  }
                  placeholder="Qty"
                />
                <FormInput
                  id={`wo-line-price-${idx}`}
                  name={`wo-line-price-${idx}`}
                  type="text"
                  value={item.unitPrice}
                  onChange={(e) =>
                    updateLineItem(idx, "unitPrice", e.target.value)
                  }
                  placeholder="Unit $"
                />
                <Button
                  label=""
                  className="btn-sm btn-rounded btn-outline-danger"
                  icon={<Icon name="bx-x" />}
                  onClick={() => removeLineItem(idx)}
                />
              </div>
            ))}
            <Button
              label="Add Line Item"
              className="btn btn-outline btn-sm"
              icon={<Icon name="bx-plus" />}
              onClick={addLineItem}
            />
          </FormField>
          <div className="mr-panel-actions">
            <Button
              label={isResubmit ? "Resubmit Work Order" : "Submit Work Order"}
              className="btn btn-primary"
              icon={<Icon name="bx-send" />}
              disabled={!scopeValid || !costValid}
              onClick={handleSubmit}
            />
          </div>
        </div>
      </PanelContent>
    </Panel>
  );
}
