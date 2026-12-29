"use client";
import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { SRLineItemsEditor } from "@components/ServiceRequest";
import { useInvoiceForm } from "@maintenanceRequest/[mruid]/hooks";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import { centsToDollars, dollarsToCents } from "@utils/currencyMapper";
import type {
  SubmitInvoicePayload,
  MRWorkOrder,
} from "@interfaces/maintenanceRequest.interface";
import {
  FileInput,
  FormField,
  FormInput,
  FormLabel,
  Button,
  Modal,
  Form,
} from "@components/FormElements";

interface SubmitInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: SubmitInvoicePayload) => void;
  isSubmitting?: boolean;
  cuid: string;
  mruid: string;
  workOrder?: MRWorkOrder;
  existingAttachment?: { url: string; filename?: string } | null;
}

function ConfidencePill({ confidence }: { confidence: number }) {
  const pct = Math.round(confidence * 100);
  const tier = pct >= 80 ? "high" : pct >= 50 ? "med" : "low";
  return (
    <span className={`mr-confidence-pill mr-confidence-pill--${tier}`}>
      <Icon name="bx-check-circle" />
      {pct}% confidence
    </span>
  );
}

export function SubmitInvoiceModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  cuid,
  mruid,
  workOrder,
  existingAttachment,
}: SubmitInvoiceModalProps) {
  const t = useTranslations();
  const { hasFeature } = useEntitlements();
  const { isTenant, isVendor } = useUnifiedPermissions();
  const isExternalUser = isTenant || isVendor;
  const canScanInvoice = hasFeature("aiInvoiceScanning");

  const {
    form,
    isScanning,
    scanConfidence,
    scannedFileName,
    handleScanInvoice,
    resetScan,
    addLineItem,
    removeLineItem,
    updateLineItem,
    reset,
  } = useInvoiceForm(cuid, mruid);

  const hasApprovedWorkOrder = workOrder?.status === "approved";
  const blocked = !!workOrder && !hasApprovedWorkOrder;

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = form.onSubmit(
    ({ description, amount, lineItems, attachment }) => {
      if (blocked) return;
      onSubmit({
        description,
        amount: parseFloat(amount),
        lineItems: (lineItems ?? [])
          .filter((l) => l.description)
          .map((l) => ({
            description: l.description,
            quantity: l.quantity,
            unitPriceInCents: dollarsToCents(l.unitPrice || "0"),
            amountInCents: l.amountInCents,
          })),
        attachment,
      });
    }
  );

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="large" destroyOnHidden>
      <Modal.Header title="Submit Invoice" onClose={handleClose} />
      <Modal.Content>
        <Form
          id="submit-invoice-form"
          onSubmit={handleSubmit}
          className="resource-form"
        >
          {blocked && (
            <Banner
              type="warning"
              icon="bx-error"
              title="No approved work order"
              description="An approved work order is required before submitting an invoice."
            />
          )}
          {hasApprovedWorkOrder && (
            <Banner
              type="info"
              icon="bx-check-shield"
              title={`Linked to approved work order — $${centsToDollars(workOrder!.estimatedCostInCents)} estimated`}
              description="Invoice amount may differ from the estimate if actual costs changed."
            />
          )}

          {/* ── Existing attachment (from prior AI scan) ──────────────── */}
          {existingAttachment && (
            <div className="mr-invoice-existing-attachment">
              <Icon
                name="bx-file"
                className="mr-invoice-existing-attachment__icon"
              />
              <Link
                href={existingAttachment.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mr-invoice-existing-attachment__link"
              >
                {existingAttachment.filename ?? "Previously uploaded invoice"}
              </Link>
            </div>
          )}

          {/* ── Upload zone / AI scan ─────────────────────────────────── */}
          {canScanInvoice ? (
            isScanning ? (
              <div className="mr-invoice-scanning">
                <Icon
                  name="bx-loader-alt"
                  className="mr-invoice-scanning__spinner"
                />
                <span className="mr-invoice-scanning__label">
                  Scanning invoice — AI is extracting details…
                </span>
              </div>
            ) : scanConfidence !== null && scannedFileName ? (
              <div className="mr-ai-scan-preview">
                <div className="mr-ai-scan-preview__header">
                  <Icon name="bx-file" />
                  <span>{scannedFileName}</span>
                  <ConfidencePill confidence={scanConfidence} />
                  <Button
                    label="Re-scan"
                    className="btn btn-outline btn-sm"
                    type="button"
                    onClick={resetScan}
                  />
                </div>
                <div className="mr-ai-scan-preview__body">
                  {form.values.description && (
                    <div className="mr-ai-card__row">
                      <span className="mr-ai-card__row-label">Description</span>
                      <span className="mr-ai-card__vendor-name">
                        {form.values.description.length > 80
                          ? `${form.values.description.slice(0, 80)}…`
                          : form.values.description}
                      </span>
                    </div>
                  )}
                  {form.values.amount && (
                    <div className="mr-ai-card__row">
                      <span className="mr-ai-card__row-label">Amount</span>
                      <span className="mr-ai-card__vendor-name">
                        ${form.values.amount}
                      </span>
                    </div>
                  )}
                  {form.values.lineItems &&
                    form.values.lineItems.length > 0 && (
                      <div className="mr-ai-card__row">
                        <span className="mr-ai-card__row-label">
                          Line Items
                        </span>
                        <span className="mr-ai-card__vendor-name">
                          {form.values.lineItems.length} items extracted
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
                <p className="mr-invoice-upload-zone__title">Scan with AI</p>
                <ul className="mr-invoice-upload-zone__features">
                  <li>
                    <Icon name="bx-scan" /> Reads invoice details automatically
                  </li>
                  <li>
                    <Icon name="bx-list-check" /> Extracts line items, amounts,
                    and descriptions
                  </li>
                  <li>
                    <Icon name="bx-edit" /> You review and edit before
                    submitting
                  </li>
                </ul>
                <FileInput
                  accept="image/jpeg,image/png,image/webp,.pdf"
                  fileType="document"
                  onChange={handleScanInvoice}
                  instructionText="JPG, PNG, WEBP or PDF"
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
              title="AI invoice scanning — Growth plan and above"
              description="Upgrade to Growth or Portfolio to auto-fill invoice fields by uploading a photo or PDF."
            />
          ) : null}

          <div className="mr-invoice-divider">
            <span>or fill in manually</span>
          </div>

          {/* ── Form fields ───────────────────────────────────────────── */}
          <div className="form-row-2">
            <FormField
              error={{
                msg: (form.errors.description as string) ?? "",
                touched: form.isTouched("description"),
              }}
            >
              <FormLabel
                htmlFor="si-desc"
                label="Invoice Description"
                required
              />
              <FormInput
                id="si-desc"
                name="description"
                type="text"
                value={form.values.description}
                onChange={(e) =>
                  form.setFieldValue("description", e.target.value)
                }
                hasError={!!form.errors.description}
                placeholder="Brief description of work performed"
              />
            </FormField>
            <FormField>
              <FormLabel htmlFor="si-amount" label="Total Amount ($)" />
              <FormInput
                id="si-amount"
                name="amount"
                type="text"
                value={form.values.amount}
                onChange={() => {}}
                placeholder="Calculated from line items"
                disabled
              />
            </FormField>
          </div>
          <div className="form-row">
            <SRLineItemsEditor
              lineItems={form.values.lineItems ?? []}
              onAdd={addLineItem}
              onRemove={removeLineItem}
              onUpdate={updateLineItem}
              idPrefix="si"
            />
          </div>
        </Form>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={handleClose}
          type="button"
          disabled={isSubmitting}
        />
        <Button
          label="Submit Invoice"
          className="btn btn-primary"
          type="submit"
          formId="submit-invoice-form"
          disabled={blocked || isScanning}
          loading={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
}
