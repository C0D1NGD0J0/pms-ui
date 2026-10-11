"use client";

import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import React, { useEffect } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "mantine-form-zod-resolver";
import type { RevokeGuestPassFormValues } from "@validations/guestPass.validations";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";
import {
  REVOKE_REASON_MAX_LENGTH,
  revokeGuestPassSchema,
} from "@validations/guestPass.validations";

interface RevokeGuestPassModalProps {
  isOpen: boolean;
  visitorName?: string;
  isRevoking?: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
}

export function RevokeGuestPassModal({
  isOpen,
  visitorName,
  isRevoking = false,
  onClose,
  onConfirm,
}: RevokeGuestPassModalProps) {
  const t = useTranslations("guestPass");
  const form = useForm<RevokeGuestPassFormValues>({
    initialValues: { reason: "" },
    validate: zodResolver(revokeGuestPassSchema),
    validateInputOnChange: true,
  });

  const { reset } = form;
  useEffect(() => {
    if (!isOpen) reset();
  }, [isOpen, reset]);

  const reasonLength = form.values.reason.trim().length;
  const reasonError = form.errors.reason
    ? t("confirm.revokeReasonTooLong", { max: REVOKE_REASON_MAX_LENGTH })
    : "";

  const handleConfirm = () => {
    if (form.validate().hasErrors) return;
    onConfirm(form.values.reason.trim() || undefined);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title={t("confirm.revokeTitle")} onClose={onClose} />
      <Modal.Content>
        <div className="modal-notice">
          <Icon name="bx-error-circle" />
          <p>
            {visitorName && (
              <>
                <strong>{visitorName}</strong>
                {" — "}
              </>
            )}
            {t("confirm.revokeMessage")}
          </p>
        </div>
        <FormField error={{ msg: reasonError, touched: true }}>
          <FormLabel
            htmlFor="revoke-reason"
            label={t("confirm.revokeReason")}
          />
          <TextArea
            id="revoke-reason"
            name="revoke-reason"
            value={form.values.reason}
            onChange={(e) => form.setFieldValue("reason", e.target.value)}
            placeholder={t("confirm.revokeReasonPlaceholder")}
            rows={3}
            disabled={isRevoking}
            ariaDescribedBy="revoke-reason-count"
          />
          <small id="revoke-reason-count" className="field-hint">
            {t("confirm.revokeReasonCount", {
              count: reasonLength,
              max: REVOKE_REASON_MAX_LENGTH,
            })}
          </small>
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label={t("confirm.keepPass")}
          className="btn btn-outline"
          onClick={onClose}
          disabled={isRevoking}
        />
        <Button
          label={t("confirm.revokeConfirm")}
          className="btn btn-danger"
          onClick={handleConfirm}
          disabled={!!reasonError}
          loading={isRevoking}
          loadingText={t("confirm.revoking")}
        />
      </Modal.Footer>
    </Modal>
  );
}
