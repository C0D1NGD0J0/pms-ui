import React, { useMemo } from "react";
import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { toDateInputString } from "@utils/dateFormatter";
import type { ManualActivationPayload } from "@interfaces/lease.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  FileInput,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";
import {
  MANUAL_ACTIVATION_NOTES_MAX_LENGTH,
  SIGNED_DOCUMENT_MAX_SIZE_MB,
  buildManualActivationSchema,
  ManualActivationFormValues,
} from "@validations/lease.validations";

interface ManualActivationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (payload: ManualActivationPayload) => Promise<void>;
  tenantName: string;
  isLoading?: boolean;
}

export const ManualActivationModal: React.FC<ManualActivationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  tenantName,
  isLoading = false,
}) => {
  const t = useTranslations("leases.modals.manualActivation");
  const tc = useTranslations("common.actions");
  const today = toDateInputString();

  const schema = useMemo(() => buildManualActivationSchema(today), [today]);

  const form = useForm<ManualActivationFormValues>({
    initialValues: {
      signedDate: today,
      moveInDate: "",
      signedDocument: null,
      notes: "",
    },
    validate: zod4Resolver(schema),
  });

  const errorMessage = (field: keyof ManualActivationFormValues) => {
    const errorKey = form.errors[field];
    return errorKey
      ? t(`errors.${errorKey}`, {
          max:
            field === "notes"
              ? MANUAL_ACTIVATION_NOTES_MAX_LENGTH
              : SIGNED_DOCUMENT_MAX_SIZE_MB,
        })
      : "";
  };

  const handleClose = () => {
    form.reset();
    onClose();
  };

  const handleSubmit = async () => {
    if (form.validate().hasErrors) return;
    const { signedDate, moveInDate, signedDocument, notes } = form.getValues();
    if (!signedDocument) return;

    try {
      await onConfirm({
        signedDocument,
        signedDate,
        moveInDate: moveInDate || undefined,
        notes: notes.trim() || undefined,
      });
      form.reset();
    } catch {
      // The mutation shows the error toast; keep the modal open so the user can retry
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium">
      <Modal.Header title={t("title")} onClose={handleClose} />
      <Modal.Content>
        <div className="modal-notice">
          <Icon name="bx-info-circle" />
          <p>{t("notice", { tenant: tenantName })}</p>
        </div>

        <div className="send-signature-info">
          <div className="info-icon">
            <Icon name="bx-error" />
          </div>
          <p className="info-text">{t("importantNote")}</p>
        </div>

        <div className="form-fields">
          <FormField error={{ msg: errorMessage("signedDate"), touched: true }}>
            <FormLabel htmlFor="signedDate" label={t("signedDate")} required />
            <FormInput
              type="date"
              id="signedDate"
              name="signedDate"
              value={form.values.signedDate}
              onChange={(e) => form.setFieldValue("signedDate", e.target.value)}
              max={today}
              disabled={isLoading}
              hasError={!!form.errors.signedDate}
            />
            <small className="field-hint">{t("signedDateHint")}</small>
          </FormField>
        </div>

        <div className="form-fields">
          <FormField error={{ msg: errorMessage("moveInDate"), touched: true }}>
            <FormLabel htmlFor="moveInDate" label={t("moveInDate")} />
            <FormInput
              type="date"
              id="moveInDate"
              name="moveInDate"
              value={form.values.moveInDate}
              onChange={(e) => form.setFieldValue("moveInDate", e.target.value)}
              disabled={isLoading}
              hasError={!!form.errors.moveInDate}
            />
            <small className="field-hint">{t("moveInDateHint")}</small>
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{ msg: errorMessage("signedDocument"), touched: true }}
          >
            <FormLabel
              htmlFor="signedDocument"
              label={t("signedDocument")}
              required
            />
            <FileInput
              accept=".pdf,application/pdf"
              fileType="document"
              onChange={(file) =>
                form.setFieldValue(
                  "signedDocument",
                  Array.isArray(file) ? (file[0] ?? null) : file
                )
              }
              instructionText={t("signedDocumentInstructions", {
                max: SIGNED_DOCUMENT_MAX_SIZE_MB,
              })}
              disabled={isLoading}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField error={{ msg: errorMessage("notes"), touched: true }}>
            <FormLabel htmlFor="notes" label={t("notes")} />
            <TextArea
              id="notes"
              name="notes"
              rows={3}
              value={form.values.notes}
              onChange={(e) => form.setFieldValue("notes", e.target.value)}
              placeholder={t("notesPlaceholder")}
              maxLength={MANUAL_ACTIVATION_NOTES_MAX_LENGTH}
              disabled={isLoading}
            />
            <small className="field-hint">{t("notesHint")}</small>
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
          className="btn-primary"
          label={isLoading ? t("activating") : t("activate")}
          icon={
            <Icon
              name={isLoading ? "bx-loader-alt bx-spin" : "bx-check-circle"}
            />
          }
          onClick={handleSubmit}
          disabled={isLoading}
        />
      </Modal.Footer>
    </Modal>
  );
};
