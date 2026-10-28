import React, { useMemo } from "react";
import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { formatDate } from "@utils/dateFormatter";
import { zod4Resolver } from "mantine-form-zod-resolver";
import {
  centsToDollarAmount,
  dollarsToCents,
  formatCurrency,
} from "@utils/currencyMapper";
import {
  TERMINATION_REASON_CODES,
  TerminationReasonCode,
  TerminateLeasePayload,
} from "@interfaces/lease.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  TextArea,
  Button,
  Select,
  Modal,
} from "@components/FormElements";
import {
  TERMINATION_REASON_MAX_LENGTH,
  TERMINATION_REASON_MIN_LENGTH,
  buildTerminateLeaseSchema,
  TerminateLeaseFormValues,
} from "@validations/lease.validations";

interface TerminateLeaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: TerminateLeasePayload) => void;
  leaseStartDate: string;
  leaseEndDate: string;
  securityDeposit: number;
  currency?: string;
  isLoading?: boolean;
}

const TERMINATION_REASON_CODE_OPTIONS = TERMINATION_REASON_CODES.map(
  (code) => ({
    value: code,
    label: code,
    labelKey: `leases.modals.terminateReasonCodes.${code}`,
  })
);

const initialValues: TerminateLeaseFormValues = {
  terminationDate: "",
  reasonCode: "other",
  reason: "",
  showRefund: false,
  refundAmount: "",
  notes: "",
};

export const TerminateLeaseModal: React.FC<TerminateLeaseModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  leaseStartDate,
  leaseEndDate,
  securityDeposit,
  currency = "USD",
  isLoading = false,
}) => {
  const t = useTranslations("leases");
  const tc = useTranslations("common.actions");

  const schema = useMemo(
    () =>
      buildTerminateLeaseSchema({
        leaseStartDate,
        leaseEndDate,
        maxRefund: centsToDollarAmount(securityDeposit),
      }),
    [leaseStartDate, leaseEndDate, securityDeposit]
  );

  const form = useForm<TerminateLeaseFormValues>({
    initialValues,
    validate: zod4Resolver(schema),
  });

  const errorMessage = (field: keyof TerminateLeaseFormValues) => {
    const errorKey = form.errors[field];
    return errorKey
      ? t(`modals.terminateErrors.${errorKey}`, {
          min: TERMINATION_REASON_MIN_LENGTH,
          max: TERMINATION_REASON_MAX_LENGTH,
        })
      : "";
  };

  const handleSubmit = () => {
    if (form.validate().hasErrors) return;
    const { terminationDate, reason, reasonCode, refundAmount, notes } =
      form.getValues();
    onConfirm({
      terminationDate,
      terminationReason: reason.trim(),
      reasonCode,
      refundAmount: refundAmount ? dollarsToCents(refundAmount) : undefined,
      notes: notes || undefined,
    });
  };

  const handleClose = () => {
    form.reset();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium">
      <Modal.Header title={t("modals.terminateTitle")} onClose={handleClose} />
      <Modal.Content>
        <div className="modal-notice">
          <Icon name="bx-error-circle" />
          <p>{t("modals.terminateNotice")}</p>
        </div>

        <div className="form-fields">
          <FormField
            error={{ msg: errorMessage("terminationDate"), touched: true }}
          >
            <FormLabel
              htmlFor="terminationDate"
              label={t("modals.terminationDate")}
              required
            />
            <FormInput
              type="date"
              name="terminationDate"
              id="terminationDate"
              value={form.values.terminationDate}
              onChange={(e) =>
                form.setFieldValue("terminationDate", e.target.value)
              }
              min={leaseStartDate}
              max={leaseEndDate}
              disabled={isLoading}
              hasError={!!form.errors.terminationDate}
            />
            <small className="field-hint">
              {t("modals.terminationDateHint", {
                start: formatDate(leaseStartDate, {
                  displayFormat: "shortMonth",
                }),
                end: formatDate(leaseEndDate, { displayFormat: "shortMonth" }),
              })}
            </small>
          </FormField>
        </div>

        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel
              htmlFor="reasonCode"
              label={t("modals.terminateReasonCodeLabel")}
              required
            />
            <Select
              id="reasonCode"
              name="reasonCode"
              value={form.values.reasonCode}
              options={TERMINATION_REASON_CODE_OPTIONS}
              onChange={(
                value: string | React.ChangeEvent<HTMLSelectElement>
              ) =>
                form.setFieldValue(
                  "reasonCode",
                  (typeof value === "string"
                    ? value
                    : value.target.value) as TerminationReasonCode
                )
              }
              disabled={isLoading}
            />
            <small className="field-hint">
              {t("modals.terminateReasonCodeHint")}
            </small>
          </FormField>
        </div>

        <div className="form-fields">
          <FormField error={{ msg: errorMessage("reason"), touched: true }}>
            <FormLabel
              htmlFor="reason"
              label={t("modals.terminateReasonDetailsLabel")}
              required
            />
            <TextArea
              id="reason"
              name="reason"
              rows={4}
              value={form.values.reason}
              onChange={(e) => form.setFieldValue("reason", e.target.value)}
              placeholder={t("modals.terminateReasonPlaceholder")}
              maxLength={TERMINATION_REASON_MAX_LENGTH}
              disabled={isLoading}
            />
          </FormField>
        </div>

        <Checkbox
          id="showRefund"
          name="showRefund"
          checked={form.values.showRefund}
          onChange={(e) => form.setFieldValue("showRefund", e.target.checked)}
          label={t("modals.processRefund")}
          disabled={isLoading}
        />

        {form.values.showRefund && (
          <div className="form-fields">
            <FormField
              error={{ msg: errorMessage("refundAmount"), touched: true }}
            >
              <FormLabel
                htmlFor="refundAmount"
                label={t("modals.refundAmount")}
              />
              <FormInput
                type="number"
                id="refundAmount"
                name="refundAmount"
                value={form.values.refundAmount}
                onChange={(e) =>
                  form.setFieldValue("refundAmount", e.target.value)
                }
                min="0"
                max={String(centsToDollarAmount(securityDeposit))}
                step="0.01"
                placeholder="0.00"
                disabled={isLoading}
                hasError={!!form.errors.refundAmount}
              />
              <small className="field-hint">
                {t("modals.maxRefund", {
                  amount: formatCurrency(securityDeposit, currency),
                })}
              </small>
            </FormField>
          </div>
        )}

        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="notes" label={t("modals.terminateNotes")} />
            <TextArea
              id="notes"
              name="notes"
              rows={3}
              value={form.values.notes}
              onChange={(e) => form.setFieldValue("notes", e.target.value)}
              placeholder={t("modals.terminateNotesPlaceholder")}
              disabled={isLoading}
            />
          </FormField>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          type="button"
          label={tc("cancel")}
          className="btn-default"
          onClick={handleClose}
          icon={<Icon name="bx-x" />}
          disabled={isLoading}
        />
        <Button
          type="button"
          className="btn-danger"
          label={isLoading ? t("modals.terminating") : t("terminateLease")}
          icon={
            <i
              className={
                isLoading
                  ? "bx bx-loader-alt bx-spin"
                  : "bx bx-error-circle ghost"
              }
            ></i>
          }
          onClick={handleSubmit}
          disabled={isLoading}
        />
      </Modal.Footer>
    </Modal>
  );
};
