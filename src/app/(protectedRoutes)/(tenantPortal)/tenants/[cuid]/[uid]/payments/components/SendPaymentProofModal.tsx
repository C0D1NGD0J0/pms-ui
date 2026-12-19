"use client";

import { format } from "date-fns";
import { useForm } from "@mantine/form";
import { useTranslations } from "next-intl";
import React, { useEffect, useState } from "react";
import { centsToDollars } from "@utils/currencyMapper";
import { zod4Resolver } from "mantine-form-zod-resolver";
import {
  PaymentProofFormValues,
  paymentProofSchema,
} from "@validations/payment.validations";
import {
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  FileInput,
  Button,
  Modal,
} from "@components/FormElements";

// Matches the API's receipt upload limits (diskStorage `receipt.file`)
const RECEIPT_ACCEPT = "image/jpeg,image/png,image/webp,.pdf";
const RECEIPT_MAX_MB = 10;

interface SendPaymentProofModalProps {
  isOpen: boolean;
  amountInCents: number; // the full charge — proof must be for the whole amount
  currencySymbol: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: PaymentProofFormValues, receipt: File) => void;
  onError: (message: string) => void;
}

const emptyValues = (amountInCents: number): PaymentProofFormValues => ({
  amount: Number(centsToDollars(amountInCents)),
  paidAt: "",
  bankName: "",
  senderName: "",
  reference: "",
});

/** Tenant: proof of a charge paid outside the app — a receipt and the payment details. */
export const SendPaymentProofModal: React.FC<SendPaymentProofModalProps> = ({
  isOpen,
  amountInCents,
  currencySymbol,
  isSubmitting,
  onClose,
  onSubmit,
  onError,
}) => {
  const t = useTranslations("tenantPortal.payments.proof");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptTouched, setReceiptTouched] = useState(false);
  const form = useForm<PaymentProofFormValues>({
    initialValues: emptyValues(amountInCents),
    validate: zod4Resolver(paymentProofSchema),
  });

  useEffect(() => {
    if (!isOpen) {
      form.setValues(emptyValues(amountInCents));
      form.resetTouched();
      setReceipt(null);
      setReceiptTouched(false);
    }
    // Reset only when the modal closes
  }, [isOpen]);

  const fieldError = (name: keyof PaymentProofFormValues) => ({
    msg: (form.errors[name] as string) ?? "",
    touched: form.isTouched(name) || !!form.errors[name],
  });

  const handleSubmit = () => {
    setReceiptTouched(true);
    const { hasErrors } = form.validate();
    if (hasErrors || !receipt) return;
    onSubmit(form.values, receipt);
  };

  const textField = (name: "bankName" | "senderName" | "reference") => (
    <FormField error={fieldError(name)}>
      <FormLabel htmlFor={name} label={t(`fields.${name}`)} required />
      <FormInput
        id={name}
        name={name}
        value={form.values[name]}
        onChange={(e) => form.setFieldValue(name, e.target.value)}
        maxLength={100}
        disabled={isSubmitting}
        hasError={!!form.errors[name]}
      />
    </FormField>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium">
      <Modal.Header title={t("title")} onClose={onClose} />
      <Modal.Content>
        <div className="modal-body resource-form">
          <p className="text-muted">{t("description")}</p>

          <FormField
            error={{
              // FormField shows any message it's given, so only pass one after a submit attempt
              msg: receiptTouched && !receipt ? t("receiptRequired") : "",
              touched: receiptTouched,
            }}
          >
            <FormLabel htmlFor="receipt" label={t("fields.receipt")} required />
            <FileInput
              accept={RECEIPT_ACCEPT}
              fileType="document"
              totalSizeAllowed={RECEIPT_MAX_MB}
              instructionText={t("receiptHint", { size: RECEIPT_MAX_MB })}
              onChange={(picked) =>
                setReceipt(Array.isArray(picked) ? (picked[0] ?? null) : picked)
              }
              onError={onError}
              disabled={isSubmitting}
            />
          </FormField>

          <div className="form-row-2">
            <FormField error={fieldError("amount")}>
              <FormLabel
                htmlFor="amount"
                label={`${t("fields.amount")} (${currencySymbol})`}
                required
              />
              <FormInput
                type="number"
                id="amount"
                name="amount"
                value={form.values.amount || ""}
                readOnly
                disabled={isSubmitting}
              />
              <small className="field-hint">{t("amountHint")}</small>
            </FormField>
            <FormField error={fieldError("paidAt")}>
              <FormLabel htmlFor="paidAt" label={t("fields.paidAt")} required />
              <DatePicker
                id="paidAt"
                name="paidAt"
                value={form.values.paidAt}
                onChange={(val) => form.setFieldValue("paidAt", val)}
                maxDate={format(new Date(), "yyyy-MM-dd")}
                disabled={isSubmitting}
                hasError={!!form.errors.paidAt}
              />
            </FormField>
          </div>

          <div className="form-row-2">
            {textField("bankName")}
            {textField("senderName")}
          </div>
          {textField("reference")}
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label={t("cancel")}
          className="btn-outline"
          onClick={onClose}
          disabled={isSubmitting}
        />
        <Button
          label={t("submit")}
          className="btn-primary"
          onClick={handleSubmit}
          disabled={isSubmitting}
          loading={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
};
