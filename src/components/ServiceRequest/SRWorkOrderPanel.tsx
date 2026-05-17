import { StatusBadge } from "@components/Badge";
import { InfoGrid } from "@components/InfoGrid";
import { Icon } from "@src/components/Icon/Icon";
import { formatDate } from "@utils/dateFormatter";
import React, { ChangeEvent, useState } from "react";
import { formatCurrency } from "@utils/currencyMapper";
import {
  WO_STATUS_BADGE,
  WO_STATUS_LABEL,
} from "@utils/statusMaps";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  RichTextArea,
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Select,
  Button,
} from "@components/FormElements";
import type {
  SubmitWorkOrderPayload,
  MRWorkOrderLineItem,
  MaintenanceRequest,
  MRInvoiceSource,
} from "@interfaces/maintenanceRequest.interface";

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

const invoiceSourceOptions: { label: string; value: MRInvoiceSource }[] = [
  { label: "Manual", value: "manual" },
  { label: "QuickBooks", value: "quickbooks" },
  { label: "FreshBooks", value: "freshbooks" },
  { label: "Jobber", value: "jobber" },
];

// ── useWorkOrderForm ────────────────────────────────────────────────────────

export function useWorkOrderForm(
  onSubmit: (payload: SubmitWorkOrderPayload) => void
) {
  const [scope, setScope] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [notes, setNotes] = useState("");
  const [invoiceSource, setInvoiceSource] =
    useState<MRInvoiceSource>("manual");
  const [externalInvoiceId, setExternalInvoiceId] = useState("");
  const [externalInvoiceUrl, setExternalInvoiceUrl] = useState("");
  const [lineItems, setLineItems] = useState<MRWorkOrderLineItem[]>([
    { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
  ]);
  const [priceDisplays, setPriceDisplays] = useState<Record<number, string>>(
    {}
  );
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const scopeValid = scope.replace(/<[^>]*>/g, "").trim().length >= 10;
  const isExternalSource = invoiceSource !== "manual";

  const activeLineItems = lineItems.filter((l) => l.description.trim());
  const hasLineItems = activeLineItems.length > 0;

  const lineItemsTotal = activeLineItems.reduce(
    (sum, l) => sum + l.amountInCents,
    0
  );

  const effectiveCostInCents = hasLineItems
    ? lineItemsTotal
    : Math.round(parseFloat(estimatedCost || "0") * 100);
  const costValid = effectiveCostInCents > 0;

  const lineItemErrors = lineItems.map((item) => ({
    description: !item.description.trim() ? "Description is required" : "",
    quantity: item.quantity <= 0 ? "Must be greater than 0" : "",
    unitPrice: item.unitPriceInCents <= 0 ? "Must be greater than 0" : "",
  }));

  const lineItemsValid =
    !hasLineItems ||
    activeLineItems.every(
      (l) => l.description.trim() && l.quantity > 0 && l.unitPriceInCents > 0
    );

  const formValid = scopeValid && costValid && lineItemsValid;

  const addLineItem = () =>
    setLineItems((prev) => [
      ...prev,
      { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
    ]);

  const removeLineItem = (idx: number) =>
    setLineItems((prev) => prev.filter((_, i) => i !== idx));

  const updateLineItem = (
    idx: number,
    field: keyof MRWorkOrderLineItem,
    value: string
  ) => {
    if (field === "unitPriceInCents") {
      setPriceDisplays((prev) => ({ ...prev, [idx]: value }));
      const dollars = parseFloat(value) || 0;
      const cents = Math.round(dollars * 100);
      setLineItems((prev) =>
        prev.map((item, i) => {
          if (i !== idx) return item;
          return {
            ...item,
            unitPriceInCents: cents,
            amountInCents: item.quantity * cents,
          };
        })
      );
      return;
    }

    setLineItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = {
          ...item,
          [field]: field === "description" ? value : parseFloat(value) || 0,
        };
        updated.amountInCents = updated.quantity * updated.unitPriceInCents;
        return updated;
      })
    );
  };

  const handleSubmit = () => {
    setTouched({ scope: true, estimatedCost: true, lineItems: true });
    if (!formValid) return;
    onSubmit({
      scope: scope.trim(),
      estimatedCostInCents: effectiveCostInCents,
      notes: notes.trim() || undefined,
      lineItems: lineItems.filter((l) => l.description),
      invoiceSource,
      externalInvoiceId: isExternalSource
        ? externalInvoiceId.trim() || undefined
        : undefined,
      externalInvoiceUrl: isExternalSource
        ? externalInvoiceUrl.trim() || undefined
        : undefined,
    });
    setScope("");
    setEstimatedCost("");
    setNotes("");
    setInvoiceSource("manual");
    setExternalInvoiceId("");
    setExternalInvoiceUrl("");
    setLineItems([
      { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
    ]);
    setPriceDisplays({});
  };

  return {
    scope,
    setScope,
    estimatedCost,
    setEstimatedCost,
    notes,
    setNotes,
    invoiceSource,
    setInvoiceSource,
    externalInvoiceId,
    setExternalInvoiceId,
    externalInvoiceUrl,
    setExternalInvoiceUrl,
    isExternalSource,
    lineItems,
    scopeValid,
    costValid,
    formValid,
    lineItemErrors,
    lineItemsTotal,
    hasLineItems,
    priceDisplays,
    touched,
    setTouched,
    addLineItem,
    removeLineItem,
    updateLineItem,
    handleSubmit,
  };
}

// ── SRWorkOrderPanel ─────────────────────────────────────────────────────────

export interface SRWorkOrderPanelProps {
  workOrder: MaintenanceRequest["workOrder"];
  isActive: boolean;
  onSubmit: (p: SubmitWorkOrderPayload) => void;
  isSubmitting: boolean;
}

export function SRWorkOrderPanel({
  workOrder,
  isActive,
  onSubmit,
  isSubmitting,
}: SRWorkOrderPanelProps) {
  const {
    scope,
    setScope,
    estimatedCost,
    setEstimatedCost,
    notes,
    setNotes,
    invoiceSource,
    setInvoiceSource,
    externalInvoiceId,
    setExternalInvoiceId,
    externalInvoiceUrl,
    setExternalInvoiceUrl,
    isExternalSource,
    lineItems,
    scopeValid,
    costValid,
    formValid,
    lineItemErrors,
    lineItemsTotal,
    hasLineItems,
    priceDisplays,
    touched,
    setTouched,
    addLineItem,
    removeLineItem,
    updateLineItem,
    handleSubmit,
  } = useWorkOrderForm(onSubmit);

  const isResubmit = workOrder?.status === "rejected" && isActive;
  const [showForm, setShowForm] = useState(isResubmit);

  // Request is closed/cancelled — nothing to show if no work order was submitted
  if (!isActive && !workOrder) return null;

  // When closed, always show read-only (never the submission form)
  if (workOrder && (workOrder.status !== "rejected" || !isActive)) {
    return (
      <PanelsWrapper>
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
                  {typeof workOrder.scope === "object"
                    ? workOrder.scope.text
                    : workOrder.scope}
                </p>
              </div>
              <InfoGrid
                items={[
                  {
                    label: "Estimated Cost",
                    value: formatCurrency(workOrder.estimatedCostInCents),
                    highlight: true,
                  },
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
              {(workOrder.lineItems?.length ?? 0) > 0 && (
                <>
                  <h4 className="section-title">Line Items</h4>
                  <InfoGrid
                    items={workOrder.lineItems!.map((item) => ({
                      label: `${item.description} (x${item.quantity})`,
                      value: formatCurrency(item.amountInCents),
                    }))}
                  />
                </>
              )}
              {workOrder.status === "pending_review" && (
                <p className="mr-description muted">
                  <i className="bx bx-info-circle" /> Your work order is
                  awaiting PM review. You will be able to accept the assignment
                  once it is approved.
                </p>
              )}
            </div>
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    );
  }

  if (!showForm && !isResubmit && isActive) {
    return (
      <PanelsWrapper>
        <Panel variant="alt-2">
          <PanelHeader header={{ title: "Work Order" }} />
          <PanelContent>
            <div className="mr-panel-body">
              <p className="mr-description">
                Submit a work order for PM approval before accepting this
                assignment. Include scope of work, estimated cost, and line
                items.
              </p>
              <div className="mr-panel-actions">
                <Button
                  label="Add Work Order"
                  className="btn btn-primary"
                  icon={<i className="bx bx-plus" />}
                  onClick={() => setShowForm(true)}
                />
              </div>
            </div>
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    );
  }

  return (
    <PanelsWrapper>
      <Panel variant="alt-2">
        <PanelHeader
          header={{
            title: isResubmit ? "Resubmit Work Order" : "Work Order",
          }}
        />
        <PanelContent>
          <div className="mr-panel-body resource-form">
            {isResubmit && workOrder?.rejectionReason && (
              <div className="mr-completion-note mr-completion-note--warning">
                <p>
                  <strong>Rejection reason:</strong> {workOrder.rejectionReason}
                </p>
              </div>
            )}
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="wo-scope" label="Scope of Work" required />
                <RichTextArea
                  name="wo-scope"
                  value={scope}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setScope(e.target.value)
                  }
                  placeholder="Describe the work to be performed, materials needed, and estimated time…"
                  rows={5}
                  disabled={isSubmitting}
                />
              </FormField>
              {touched.scope && !scopeValid && (
                <span className="sr-field-error">
                  Scope must be at least 10 characters
                </span>
              )}
            </div>

            <div className="form-row-2">
              {!hasLineItems && (
                <FormField
                  error={{
                    msg: !costValid ? "Estimated cost is required" : "",
                    touched: !!touched.estimatedCost,
                  }}
                >
                  <FormLabel
                    htmlFor="wo-cost"
                    label="Estimated Cost"
                    required
                  />
                  <FormInput
                    id="wo-cost"
                    name="wo-cost"
                    type="text"
                    value={estimatedCost}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setEstimatedCost(e.target.value)
                    }
                    onBlur={() =>
                      setTouched((prev) => ({ ...prev, estimatedCost: true }))
                    }
                    placeholder="0.00"
                    disabled={isSubmitting}
                    hasError={!!touched.estimatedCost && !costValid}
                  />
                </FormField>
              )}
              <FormField>
                <FormLabel
                  htmlFor="wo-invoice-source"
                  label="Invoice Source"
                />
                <Select
                  id="wo-invoice-source"
                  name="wo-invoice-source"
                  value={invoiceSource}
                  options={invoiceSourceOptions}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                    setInvoiceSource(e.target.value as MRInvoiceSource)
                  }
                  disabled={isSubmitting}
                />
              </FormField>
            </div>

            {isExternalSource && (
              <div className="form-row-2">
                <FormField>
                  <FormLabel
                    htmlFor="wo-ext-invoice-id"
                    label="External Invoice ID"
                  />
                  <FormInput
                    id="wo-ext-invoice-id"
                    name="wo-ext-invoice-id"
                    type="text"
                    value={externalInvoiceId}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setExternalInvoiceId(e.target.value)
                    }
                    placeholder="e.g. INV-00123"
                    disabled={isSubmitting}
                  />
                </FormField>
                <FormField>
                  <FormLabel
                    htmlFor="wo-ext-invoice-url"
                    label="External Invoice URL"
                  />
                  <FormInput
                    id="wo-ext-invoice-url"
                    name="wo-ext-invoice-url"
                    type="url"
                    value={externalInvoiceUrl}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setExternalInvoiceUrl(e.target.value)
                    }
                    placeholder="https://..."
                    disabled={isSubmitting}
                  />
                </FormField>
              </div>
            )}

            <div className="form-fields">
              <FormField>
                <FormLabel
                  htmlFor="wo-notes"
                  label="Additional Notes (optional)"
                />
                <TextArea
                  id="wo-notes"
                  name="wo-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any scheduling notes, access requirements, etc."
                  rows={3}
                  disabled={isSubmitting}
                />
              </FormField>
            </div>

            <div className="form-fields">
              <FormField>
                <FormLabel
                  htmlFor="wo-lines"
                  label="Line Items (optional)"
                  className="mb-4"
                />
                {lineItems.map((item: MRWorkOrderLineItem, idx: number) => (
                  <div
                    key={idx}
                    className="mr-line-item-row resource-form mb-4"
                  >
                    <FormField
                      error={{
                        msg: lineItemErrors[idx]?.description || "",
                        touched:
                          !!touched.lineItems && !!item.description.trim(),
                      }}
                    >
                      {idx === 0 && (
                        <FormLabel
                          htmlFor={`wo-line-desc-${idx}`}
                          label="Description"
                        />
                      )}
                      <FormInput
                        id={`wo-line-desc-${idx}`}
                        name={`wo-line-desc-${idx}`}
                        type="text"
                        value={item.description}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          updateLineItem(idx, "description", e.target.value)
                        }
                        placeholder="e.g. Cartridge replacement"
                        disabled={isSubmitting}
                        hasError={
                          !!touched.lineItems &&
                          !!lineItemErrors[idx]?.description
                        }
                      />
                    </FormField>
                    <FormField
                      error={{
                        msg: lineItemErrors[idx]?.quantity || "",
                        touched:
                          !!touched.lineItems && !!item.description.trim(),
                      }}
                    >
                      {idx === 0 && (
                        <FormLabel
                          htmlFor={`wo-line-qty-${idx}`}
                          label="Qty"
                        />
                      )}
                      <FormInput
                        id={`wo-line-qty-${idx}`}
                        name={`wo-line-qty-${idx}`}
                        type="text"
                        value={String(item.quantity)}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          updateLineItem(idx, "quantity", e.target.value)
                        }
                        placeholder="1"
                        disabled={isSubmitting}
                        hasError={
                          !!touched.lineItems &&
                          !!lineItemErrors[idx]?.quantity
                        }
                      />
                    </FormField>
                    <FormField
                      error={{
                        msg: lineItemErrors[idx]?.unitPrice || "",
                        touched:
                          !!touched.lineItems && !!item.description.trim(),
                      }}
                    >
                      {idx === 0 && (
                        <FormLabel
                          htmlFor={`wo-line-price-${idx}`}
                          label="Unit Price"
                        />
                      )}
                      <FormInput
                        id={`wo-line-price-${idx}`}
                        name={`wo-line-price-${idx}`}
                        type="text"
                        value={
                          priceDisplays[idx] ??
                          String(item.unitPriceInCents / 100)
                        }
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          updateLineItem(
                            idx,
                            "unitPriceInCents",
                            e.target.value
                          )
                        }
                        placeholder="0.00"
                        disabled={isSubmitting}
                        hasError={
                          !!touched.lineItems &&
                          !!lineItemErrors[idx]?.unitPrice
                        }
                      />
                    </FormField>
                    <div className="mr-line-item-actions">
                      <Icon
                        className="btn-ghost danger btn-outline"
                        name="bx-trash"
                        size="2rem"
                        onClick={() => removeLineItem(idx)}
                      />
                      <Icon
                        className="btn-ghost primary btn-outline"
                        name="bx-plus"
                        size="2rem"
                        disabled={isSubmitting}
                        onClick={() => addLineItem()}
                      />
                    </div>
                  </div>
                ))}
              </FormField>
            </div>

            {lineItemsTotal > 0 && (
              <div className="mr-line-items-total">
                <span className="info-label">
                  <strong>Estimated Total</strong>
                </span>
                <span className="highlight-value">
                  <strong>{(lineItemsTotal / 100).toFixed(2)}</strong>
                </span>
              </div>
            )}

            <div className="mr-panel-actions">
              {!isResubmit && (
                <Button
                  label="Cancel"
                  className="btn btn-default"
                  onClick={() => setShowForm(false)}
                  disabled={isSubmitting}
                />
              )}
              <Button
                label={
                  isResubmit ? "Resubmit Work Order" : "Submit Work Order"
                }
                className="btn btn-primary"
                icon={<i className="bx bx-check" />}
                disabled={!formValid || isSubmitting}
                loading={isSubmitting}
                onClick={handleSubmit}
              />
            </div>
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
}
