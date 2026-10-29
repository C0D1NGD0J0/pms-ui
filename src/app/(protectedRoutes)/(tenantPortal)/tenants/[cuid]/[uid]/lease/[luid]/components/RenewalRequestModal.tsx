import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import React, { useState, useMemo } from "react";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Select,
  Modal,
} from "@components/FormElements";

const TERM_MONTH_OPTIONS = [6, 12, 18, 24, 36];

interface RenewalRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { requestedTermMonths: number; message?: string }) => void;
  isSubmitting?: boolean;
}

export const RenewalRequestModal: React.FC<RenewalRequestModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}) => {
  const t = useTranslations("tenantPortal.lease.renewalRequestModal");
  const tc = useTranslations("common.actions");
  const termOptions = useMemo(
    () =>
      TERM_MONTH_OPTIONS.map((months) => ({
        label: t("termOption", { count: months }),
        value: String(months),
      })),
    [t]
  );
  const [requestedTerm, setRequestedTerm] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!requestedTerm) {
      newErrors.requestedTerm = t("termRequired");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    setTouched({ requestedTerm: true, message: true });
    if (validateForm()) {
      onSubmit({
        requestedTermMonths: Number(requestedTerm),
        message: message.trim() || undefined,
      });
    }
  };

  const handleClose = () => {
    setRequestedTerm("");
    setMessage("");
    setErrors({});
    setTouched({});
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium">
      <Modal.Header title={t("title")} onClose={handleClose} />
      <Modal.Content>
        <div className="modal-notice">
          <Icon name="bx-info-circle" />
          <p>{t("notice")}</p>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.requestedTerm || "",
              touched: touched.requestedTerm || false,
            }}
          >
            <FormLabel
              htmlFor="renewal-requested-term"
              label={t("requestedTerm")}
              required
            />
            <Select
              id="renewal-requested-term"
              name="requestedTermMonths"
              value={requestedTerm}
              options={termOptions}
              onChange={(
                val: string | React.ChangeEvent<HTMLSelectElement>
              ) => {
                const value = typeof val === "string" ? val : val.target.value;
                setRequestedTerm(value);
                setTouched({ ...touched, requestedTerm: true });
              }}
              placeholder={t("termPlaceholder")}
              disabled={isSubmitting}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.message || "",
              touched: touched.message || false,
            }}
          >
            <FormLabel htmlFor="renewal-message" label={t("message")} />
            <TextArea
              id="renewal-message"
              name="message"
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setTouched({ ...touched, message: true });
              }}
              placeholder={t("messagePlaceholder")}
              rows={4}
              disabled={isSubmitting}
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
          disabled={isSubmitting}
        />
        <Button
          type="button"
          className="btn-primary"
          label={isSubmitting ? t("submitting") : t("submit")}
          icon={
            <Icon name={isSubmitting ? "bx-loader-alt bx-spin" : "bx-send"} />
          }
          onClick={handleSubmit}
          disabled={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
};
