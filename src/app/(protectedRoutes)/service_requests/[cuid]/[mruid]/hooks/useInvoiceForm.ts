import { useState } from "react";
import { useForm } from "@mantine/form";
import { useLineItems } from "@hooks/useLineItems";
import { useMutation } from "@tanstack/react-query";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { maintenanceService } from "@services/maintenance";
import { centsToDollarAmount } from "@utils/currencyMapper";
import {
  defaultInvoiceSubmitValues,
  InvoiceSubmitFormValues,
  invoiceSubmitSchema,
} from "@validations/maintenanceRequest.validations";

export function useInvoiceForm(cuid: string, mruid: string) {
  const { handleMutationError } = useErrorHandler();
  const [scanConfidence, setScanConfidence] = useState<number | null>(null);
  const [scannedFileName, setScannedFileName] = useState<string | null>(null);

  const form = useForm<InvoiceSubmitFormValues>({
    initialValues: { ...defaultInvoiceSubmitValues },
    validate: zod4Resolver(invoiceSubmitSchema),
    validateInputOnBlur: true,
  });

  const { addLineItem, removeLineItem, updateLineItem } = useLineItems(
    form,
    "amount"
  );

  const { mutate: scanInvoice, isPending: isScanning } = useMutation({
    mutationFn: (file: File) =>
      maintenanceService.scanInvoice(cuid, mruid, file),
    onSuccess: (res) => {
      const { extracted, attachment } = res.data;
      form.setFieldValue("description", extracted.description);
      form.setFieldValue(
        "amount",
        String(centsToDollarAmount(extracted.amountInCents))
      );
      setScanConfidence(extracted.confidence);
      if (attachment) form.setFieldValue("attachment", attachment);
      if (extracted.lineItems?.length) {
        form.setFieldValue(
          "lineItems",
          extracted.lineItems.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: String(centsToDollarAmount(item.unitPriceInCents)),
            amountInCents: item.amountInCents,
          }))
        );
      }
    },
    onError: (error) =>
      handleMutationError(
        error,
        "Could not extract invoice data. Please fill in manually."
      ),
  });

  const handleScanInvoice = (file: File | File[] | null) => {
    const f = Array.isArray(file) ? file[0] : file;
    if (!f) return;
    setScanConfidence(null);
    setScannedFileName(f.name);
    scanInvoice(f);
  };

  const resetScan = () => {
    setScanConfidence(null);
    setScannedFileName(null);
  };

  const reset = () => {
    form.reset();
    setScanConfidence(null);
    setScannedFileName(null);
  };

  return {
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
  };
}
