import { useState } from "react";
import { useForm } from "@mantine/form";
import { useMutation } from "@tanstack/react-query";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { maintenanceService } from "@services/maintenance";
import { centsToDollarAmount, dollarsToCents } from "@utils/currencyMapper";
import type { LineItemFormValue } from "@validations/maintenanceRequest.validations";
import {
  defaultWorkOrderValues,
  workOrderSchema,
} from "@validations/maintenanceRequest.validations";
import type {
  SubmitWorkOrderPayload,
  MRInvoiceSource,
  MRWorkOrder,
} from "@interfaces/maintenanceRequest.interface";

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useWorkOrderForm(
  cuid: string,
  mruid: string,
  onSubmit: (payload: SubmitWorkOrderPayload) => Promise<unknown> | void,
  initialWorkOrder?: MRWorkOrder,
  initialScheduledDate?: string
) {
  const { handleMutationError } = useErrorHandler();
  const { openNotification } = useNotification();

  const initialValues = initialWorkOrder
    ? {
        ...defaultWorkOrderValues,
        scope:
          typeof initialWorkOrder.scope === "string"
            ? initialWorkOrder.scope
            : initialWorkOrder.scope.html || initialWorkOrder.scope.text,
        estimatedCost: initialWorkOrder.estimatedCostInCents
          ? String(centsToDollarAmount(initialWorkOrder.estimatedCostInCents))
          : "",
        notes: initialWorkOrder.notes ?? "",
        // scheduledDate lives on the parent request, not on the workOrder sub-doc
        scheduledDate: initialScheduledDate
          ? initialScheduledDate.slice(0, 10)
          : "",
      }
    : defaultWorkOrderValues;

  const form = useForm({
    initialValues,
    validate: zod4Resolver(workOrderSchema),
    validateInputOnBlur: true,
  });

  const seedLineItems: LineItemFormValue[] = initialWorkOrder?.lineItems?.length
    ? initialWorkOrder.lineItems.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPrice: String(centsToDollarAmount(item.unitPriceInCents)),
        amountInCents: item.amountInCents,
      }))
    : [];

  // UI-only / complex CRUD state — kept outside the form
  const [lineItems, setLineItems] =
    useState<LineItemFormValue[]>(seedLineItems);
  const [scanConfidence, setScanConfidence] = useState<number | null>(null);
  const [scannedFileName, setScannedFileName] = useState<string | null>(null);

  // ── Derived state ──────────────────────────────────────────────────────────
  const isExternalSource = form.values.invoiceSource !== "manual";
  const activeLineItems = lineItems.filter((l) => l.description.trim());
  const hasLineItems = activeLineItems.length > 0;
  const lineItemsTotal = activeLineItems.reduce(
    (sum, l) => sum + l.amountInCents,
    0
  );
  const effectiveCostInCents = hasLineItems
    ? lineItemsTotal
    : dollarsToCents(form.values.estimatedCost || "0");
  const lineItemsValid =
    !hasLineItems ||
    activeLineItems.every(
      (l) =>
        l.description.trim() &&
        l.quantity > 0 &&
        parseFloat(l.unitPrice || "0") > 0
    );

  // ── AI scan ────────────────────────────────────────────────────────────────
  const { mutate: scanDocument, isPending: isScanning } = useMutation({
    mutationFn: (file: File) =>
      maintenanceService.scanInvoice(cuid, mruid, file),
    onSuccess: (res) => {
      const { extracted } = res.data;
      if (extracted.description)
        form.setFieldValue("scope", extracted.description);
      if (extracted.amountInCents)
        form.setFieldValue(
          "estimatedCost",
          String(centsToDollarAmount(extracted.amountInCents))
        );
      setScanConfidence(extracted.confidence ?? null);
      if (extracted.lineItems?.length) {
        setLineItems(
          extracted.lineItems.map((item: any) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: String(centsToDollarAmount(item.unitPriceInCents)),
            amountInCents: item.amountInCents,
          }))
        );
      }
      openNotification(
        "success",
        "Scan complete",
        "Fields populated from document"
      );
    },
    onError: (error) => handleMutationError(error, "Failed to scan document"),
  });

  const handleScanDocument = (file: File | File[] | null) => {
    const f = Array.isArray(file) ? file[0] : file;
    if (!f) return;
    setScanConfidence(null);
    setScannedFileName(f.name);
    scanDocument(f);
  };

  const resetScan = () => {
    setScanConfidence(null);
    setScannedFileName(null);
  };

  // ── Line item CRUD ─────────────────────────────────────────────────────────
  const addLineItem = () =>
    setLineItems((prev) => [
      ...prev,
      { description: "", quantity: 1, unitPrice: "", amountInCents: 0 },
    ]);

  const removeLineItem = (idx: number) =>
    setLineItems((prev) => prev.filter((_, i) => i !== idx));

  const updateLineItem = (idx: number, field: string, value: string) => {
    setLineItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = {
          ...item,
          [field]: field === "quantity" ? parseFloat(value) || 1 : value,
        };
        const qty =
          field === "quantity" ? parseFloat(value) || 1 : item.quantity;
        const priceDollars =
          field === "unitPrice"
            ? parseFloat(value) || 0
            : parseFloat(item.unitPrice || "0") || 0;
        updated.amountInCents = dollarsToCents(qty * priceDollars);
        return updated;
      })
    );
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    const validation = form.validate();
    if (validation.hasErrors) return;

    if (effectiveCostInCents <= 0) {
      form.setFieldError("estimatedCost", "Estimated cost is required");
      return;
    }

    if (!lineItemsValid) return;

    const {
      scope,
      notes,
      scheduledDate,
      scheduledTime,
      invoiceSource,
      externalInvoiceId,
      externalInvoiceUrl,
    } = form.values;

    // Build UTC ISO string — z.string().datetime() (Zod default) only accepts
    // the Z suffix, not local timezone offsets like +01:00.
    const buildScheduledDate = () => {
      if (!scheduledDate || !scheduledTime) return undefined;
      return new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString();
    };

    try {
      await onSubmit({
        scope: scope.trim(),
        estimatedCostInCents: effectiveCostInCents,
        notes: notes.trim() || undefined,
        scheduledDate: buildScheduledDate(),
        lineItems: activeLineItems.map((l) => ({
          description: l.description,
          quantity: l.quantity,
          unitPriceInCents: dollarsToCents(l.unitPrice || "0"),
          amountInCents: l.amountInCents,
        })),
        invoiceSource: invoiceSource as MRInvoiceSource,
        externalInvoiceId: isExternalSource
          ? externalInvoiceId.trim() || undefined
          : undefined,
        externalInvoiceUrl: isExternalSource
          ? externalInvoiceUrl.trim() || undefined
          : undefined,
      });

      // Only reset after a confirmed successful API response
      form.reset();
      setLineItems([]);
      setScanConfidence(null);
      setScannedFileName(null);
    } catch (error: any) {
      // Map API field-level validation errors back onto the form so they
      // appear inline rather than only as a generic toast.
      const apiErrors: { path: string; message: string }[] =
        error?.response?.data?.errors ?? [];

      if (apiErrors.length > 0) {
        // API field names → Mantine form field names
        const fieldMap: Record<string, string> = {
          estimatedCostInCents: "estimatedCost",
          scope: "scope",
          notes: "notes",
          scheduledDate: "scheduledDate",
          invoiceSource: "invoiceSource",
          externalInvoiceId: "externalInvoiceId",
          externalInvoiceUrl: "externalInvoiceUrl",
        };

        const formErrors: Record<string, string> = {};
        const touchedFields: Record<string, boolean> = {};

        for (const { path, message } of apiErrors) {
          // Line item errors (e.g. "lineItems.0.unitPriceInCents") are shown
          // via a generic field error on the top-level key.
          const topLevel = path.split(".")[0];
          const formField = fieldMap[topLevel] ?? topLevel;
          formErrors[formField] = message;
          touchedFields[formField] = true;
        }

        form.setErrors(formErrors);
        form.setTouched(touchedFields);
      }
    }
  };

  return {
    form,
    lineItems,
    isExternalSource,
    lineItemsTotal,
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
  };
}
