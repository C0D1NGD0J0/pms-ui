import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { centsToDollars } from "@utils/currencyMapper";
import { MR_AVAILABILITY_LABEL } from "@utils/statusMaps";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import React, { ChangeEvent, useEffect, useState, useMemo } from "react";
import { useWorkOrderForm } from "@components/ServiceRequest/useWorkOrderForm";
import { SRLineItemsEditor } from "@components/ServiceRequest/SRLineItemsEditor";
import { SRWorkOrderReadOnly } from "@components/ServiceRequest/SRWorkOrderReadOnly";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  RichTextArea,
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  FileInput,
  Select,
  Button,
} from "@components/FormElements";
import type {
  SubmitWorkOrderPayload,
  MRAvailabilityInfo,
  MaintenanceRequest,
  MRInvoiceSource,
} from "@interfaces/maintenanceRequest.interface";

const invoiceSourceOptions: { label: string; value: MRInvoiceSource }[] = [
  { label: "Manual", value: "manual" },
  { label: "QuickBooks", value: "quickbooks" },
  { label: "FreshBooks", value: "freshbooks" },
  { label: "Jobber", value: "jobber" },
];

// ── SRWorkOrderPanel ─────────────────────────────────────────────────────────

export interface SRWorkOrderPanelProps {
  cuid: string;
  mruid: string;
  workOrder: MaintenanceRequest["workOrder"];
  isActive: boolean;
  onSubmit: (p: SubmitWorkOrderPayload) => Promise<unknown> | void;
  isSubmitting: boolean;
  availabilityInfo?: MRAvailabilityInfo;
  leaseEndDate?: string; // YYYY-MM-DD — caps the scheduled date picker
  scheduledDate?: string; // pre-fill on resubmit (from request.scheduledDate)
}

export function SRWorkOrderPanel({
  cuid,
  mruid,
  workOrder,
  isActive,
  onSubmit,
  isSubmitting,
  availabilityInfo,
  leaseEndDate,
  scheduledDate,
}: SRWorkOrderPanelProps) {
  const t = useTranslations();
  const { hasFeature } = useEntitlements();
  const { isTenant, isVendor } = useUnifiedPermissions();
  const isExternalUser = isTenant || isVendor;
  const canScanDocument = hasFeature("aiInvoiceScanning");

  const {
    form,
    lineItems,
    isExternalSource,
    hasLineItems,
    effectiveCostInCents,
    lineItemsValid,
    addLineItem,
    removeLineItem,
    updateLineItem,
    handleSubmit,
    isScanning,
    scanConfidence,
    scannedFileName,
    handleScanDocument,
    resetScan,
  } = useWorkOrderForm(
    cuid,
    mruid,
    onSubmit,
    isActive && workOrder?.status === "rejected" ? workOrder : undefined,
    scheduledDate
  );

  const today = new Date().toISOString().split("T")[0];

  const availabilityOptions = availabilityInfo?.options ?? [];

  // Disable days that don't match the availability window
  const disabledDays = useMemo<((d: Date) => boolean) | undefined>(() => {
    if (availabilityOptions.includes("weekends_only"))
      return (d: Date) => d.getDay() !== 0 && d.getDay() !== 6;
    if (availabilityOptions.includes("weekdays_only"))
      return (d: Date) => d.getDay() === 0 || d.getDay() === 6;
    return undefined;
  }, [availabilityOptions]);

  // Time bounds derived from time-window options (first match wins)
  const timeBounds = useMemo(() => {
    if (availabilityOptions.includes("morning"))
      return { min: "08:00", max: "12:00" };
    if (availabilityOptions.includes("afternoon"))
      return { min: "12:00", max: "17:00" };
    if (availabilityOptions.includes("evening"))
      return { min: "17:00", max: "20:00" };
    return { min: undefined, max: undefined };
  }, [availabilityOptions]);

  const isResubmit = workOrder?.status === "rejected" && isActive;
  const [showForm, setShowForm] = useState(isResubmit);
  const [showNotes, setShowNotes] = useState(isResubmit && !!workOrder?.notes);
  const [showLineItems, setShowLineItems] = useState(false);

  // Auto-open line items when AI scan populates them
  useEffect(() => {
    if (lineItems.length > 0) setShowLineItems(true);
  }, [lineItems.length]);

  const isSubmittable =
    form.isValid() && effectiveCostInCents > 0 && lineItemsValid;

  // Request is closed/cancelled — nothing to show if no work order was submitted
  if (!isActive && !workOrder) return null;

  // When closed, always show read-only (never the submission form)
  if (workOrder && (workOrder.status !== "rejected" || !isActive)) {
    return (
      <SRWorkOrderReadOnly workOrder={workOrder}>
        {workOrder.status === "pending_review" && (
          <p className="mr-description muted">
            <Icon name="bx-info-circle" /> Your work order is awaiting PM
            review. You will be able to accept the assignment once it is
            approved.
          </p>
        )}
      </SRWorkOrderReadOnly>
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
                  icon={<Icon name="bx-plus" />}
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

            {/* ── AI document scan ───────────────────────────────────────── */}
            {canScanDocument ? (
              isScanning ? (
                <div className="mr-invoice-scanning">
                  <Icon
                    name="bx-loader-alt"
                    className="mr-invoice-scanning__spinner"
                    spin
                  />
                  <span className="mr-invoice-scanning__label">
                    Scanning document — AI is extracting details…
                  </span>
                </div>
              ) : scanConfidence !== null && scannedFileName ? (
                <div className="mr-ai-scan-preview">
                  <div className="mr-ai-scan-preview__header">
                    <Icon name="bx-file" />
                    <span>{scannedFileName}</span>
                    <span
                      className={`mr-confidence-pill mr-confidence-pill--${Math.round(scanConfidence * 100) >= 80 ? "high" : Math.round(scanConfidence * 100) >= 50 ? "med" : "low"}`}
                    >
                      <Icon name="bx-check-circle" />
                      {Math.round(scanConfidence * 100)}% confidence
                    </span>
                    <Button
                      label="Re-scan"
                      className="btn btn-outline btn-sm"
                      type="button"
                      onClick={resetScan}
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="mr-ai-scan-preview__body">
                    {form.values.scope && (
                      <div className="mr-ai-card__row">
                        <span className="mr-ai-card__row-label">Scope</span>
                        <span className="mr-ai-card__vendor-name">
                          {form.values.scope.length > 80
                            ? `${form.values.scope.slice(0, 80)}…`
                            : form.values.scope}
                        </span>
                      </div>
                    )}
                    {form.values.estimatedCost && (
                      <div className="mr-ai-card__row">
                        <span className="mr-ai-card__row-label">
                          Estimated Cost
                        </span>
                        <span className="mr-ai-card__vendor-name">
                          ${form.values.estimatedCost}
                        </span>
                      </div>
                    )}
                    {lineItems && lineItems.length > 0 && (
                      <div className="mr-ai-card__row">
                        <span className="mr-ai-card__row-label">
                          Line Items
                        </span>
                        <span className="mr-ai-card__vendor-name">
                          {lineItems.length} items extracted
                        </span>
                      </div>
                    )}
                  </div>
                  <p className="mr-ai-scan-preview__hint">
                    <Icon name="bx-info-circle" /> Review the auto-filled fields
                    below. Edit anything that looks incorrect.
                  </p>
                </div>
              ) : (
                <div className="mr-invoice-upload-zone">
                  <Icon
                    name="bx-cloud-upload"
                    className="mr-invoice-upload-zone__icon"
                  />
                  <p className="mr-invoice-upload-zone__title">
                    Scan quote with AI
                  </p>
                  <ul className="mr-invoice-upload-zone__features">
                    <li>
                      <Icon name="bx-scan" /> Reads quote details automatically
                    </li>
                    <li>
                      <Icon name="bx-list-check" /> Extracts scope, cost, and
                      line items
                    </li>
                    <li>
                      <Icon name="bx-edit" /> You review and edit before
                      submitting
                    </li>
                  </ul>
                  <FileInput
                    accept="image/jpeg,image/png,image/webp,.pdf"
                    fileType="document"
                    onChange={handleScanDocument}
                    instructionText="JPG, PNG, WEBP or PDF"
                    disabled={isSubmitting}
                  />
                  <p className="mr-ai-disclosure">
                    <Icon name="bx-info-circle" />
                    {t("common.ai.uploadDisclosure")}
                  </p>
                </div>
              )
            ) : !isExternalUser ? (
              <Banner
                type="info"
                icon="bx-lock-alt"
                title="AI document scanning — Growth plan and above"
                description="Upgrade to Growth or Portfolio to auto-fill work order fields by uploading a quote or estimate."
              />
            ) : null}

            <div className="mr-invoice-divider">
              <span>or fill in manually</span>
            </div>

            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="wo-scope" label="Scope of Work" required />
                <RichTextArea
                  name="wo-scope"
                  value={form.values.scope}
                  onChange={(e) => form.setFieldValue("scope", e.target.value)}
                  onBlur={() => form.validateField("scope")}
                  placeholder="Describe the work to be performed, materials needed, and estimated time…"
                  rows={5}
                  disabled={isSubmitting}
                />
              </FormField>
              {form.errors.scope && (
                <span className="sr-field-error">{form.errors.scope}</span>
              )}
            </div>

            <div className="form-row-2">
              <FormField>
                <FormLabel htmlFor="wo-invoice-source" label="Invoice Source" />
                <Select
                  id="wo-invoice-source"
                  name="wo-invoice-source"
                  options={invoiceSourceOptions}
                  disabled={isSubmitting}
                  value={form.values.invoiceSource}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                    form.setFieldValue(
                      "invoiceSource",
                      e.target.value as MRInvoiceSource
                    )
                  }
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
                    placeholder="e.g. INV-00123"
                    disabled={isSubmitting}
                    {...form.getInputProps("externalInvoiceId")}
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
                    placeholder="https://..."
                    disabled={isSubmitting}
                    {...form.getInputProps("externalInvoiceUrl")}
                  />
                </FormField>
              </div>
            )}

            <div className="form-row-2">
              <FormField
                error={{
                  msg: (form.errors.scheduledDate as string) ?? "",
                  touched: !!form.errors.scheduledDate,
                }}
              >
                <FormLabel
                  htmlFor="wo-scheduled-date"
                  label="Scheduled Visit Date (optional)"
                />
                <DatePicker
                  id="wo-scheduled-date"
                  name="wo-scheduled-date"
                  value={form.values.scheduledDate}
                  onChange={(val) => {
                    form.setFieldValue("scheduledDate", val);
                    if (val && disabledDays?.(new Date(val + "T00:00:00"))) {
                      form.setFieldError(
                        "scheduledDate",
                        availabilityOptions.includes("weekends_only")
                          ? "This request requires a weekend date"
                          : "This request requires a weekday date"
                      );
                    } else {
                      form.clearFieldError("scheduledDate");
                    }
                  }}
                  placeholder="Select date"
                  disablePastDates
                  minDate={today}
                  maxDate={leaseEndDate ?? undefined}
                  disabledDays={disabledDays}
                  disabled={isSubmitting}
                />
                {(availabilityInfo?.options?.length ?? 0) > 0 && (
                  <p className="wo-availability-hint">
                    {availabilityInfo!.options
                      .map(
                        (w) =>
                          MR_AVAILABILITY_LABEL[
                            w as keyof typeof MR_AVAILABILITY_LABEL
                          ] ?? w
                      )
                      .join(", ")}
                  </p>
                )}
              </FormField>
              <FormField>
                <FormLabel
                  htmlFor="wo-scheduled-time"
                  label="Scheduled Visit Time (optional)"
                />
                <FormInput
                  id="wo-scheduled-time"
                  name="wo-scheduled-time"
                  type="time"
                  min={timeBounds.min}
                  max={timeBounds.max}
                  disabled={isSubmitting || !form.values.scheduledDate}
                  {...form.getInputProps("scheduledTime")}
                />
              </FormField>
            </div>

            <div className="form-fields">
              <Button
                variant="plain"
                type="button"
                className="wo-notes-toggle"
                onClick={() => setShowNotes((v) => !v)}
                disabled={isSubmitting}
              >
                <Icon name={showNotes ? "bx-minus" : "bx-plus"} />
                Additional Notes (optional)
              </Button>
              {showNotes && (
                <RichTextArea
                  name="wo-notes"
                  value={form.values.notes}
                  onChange={(e) => form.setFieldValue("notes", e.target.value)}
                  placeholder="Any scheduling notes, access requirements, etc."
                  rows={3}
                  disabled={isSubmitting}
                />
              )}
            </div>

            <div className="form-fields">
              <Button
                variant="plain"
                type="button"
                className="wo-notes-toggle"
                onClick={() => {
                  if (!showLineItems && lineItems.length === 0) addLineItem();
                  setShowLineItems((v) => !v);
                }}
                disabled={isSubmitting}
              >
                <Icon name={showLineItems ? "bx-minus" : "bx-plus"} />
                Line Items (optional)
              </Button>
              {showLineItems && (
                <SRLineItemsEditor
                  lineItems={lineItems}
                  onAdd={addLineItem}
                  onRemove={removeLineItem}
                  onUpdate={updateLineItem}
                  disabled={isSubmitting}
                  showHeader={false}
                  idPrefix="wo"
                />
              )}
            </div>

            <FormField
              error={{
                msg: (form.errors.estimatedCost as string) ?? "",
                touched: !!form.errors.estimatedCost,
              }}
            >
              <FormLabel htmlFor="wo-cost" label="Estimated Cost" required />
              <FormInput
                id="wo-cost"
                name="wo-cost"
                type="text"
                placeholder="0.00"
                readOnly={hasLineItems}
                disabled={isSubmitting}
                hasError={!!form.errors.estimatedCost}
                value={
                  hasLineItems
                    ? centsToDollars(effectiveCostInCents)
                    : form.values.estimatedCost
                }
                onChange={
                  hasLineItems
                    ? undefined
                    : (e) => form.setFieldValue("estimatedCost", e.target.value)
                }
              />
            </FormField>

            <div className="mr-panel-actions">
              {!isResubmit && (
                <Button
                  label="Cancel"
                  className="btn btn-default"
                  onClick={() => setShowForm(false)}
                  disabled={isSubmitting || isScanning}
                />
              )}
              <Button
                label={isResubmit ? "Resubmit Work Order" : "Submit Work Order"}
                className="btn btn-primary"
                icon={<Icon name="bx-check" />}
                disabled={!isSubmittable || isSubmitting || isScanning}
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
