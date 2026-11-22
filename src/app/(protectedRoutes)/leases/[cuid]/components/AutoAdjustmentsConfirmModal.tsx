import React from "react";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@components/FormElements";

export interface AutoAdjustmentsConfirmModalProps {
  isOpen: boolean;
  /** Details the form changed on its own, e.g. after switching rent to yearly */
  changes: string[];
  onConfirm: () => void;
  onReview: () => void;
}

/** Asked before a lease is saved when the form filled in or changed details for the user. */
export const AutoAdjustmentsConfirmModal = ({
  isOpen,
  changes,
  onConfirm,
  onReview,
}: AutoAdjustmentsConfirmModalProps) => {
  const t = useTranslations("leases.form.autoAdjust");

  return (
    <Modal isOpen={isOpen} onClose={onReview} size="small" destroyOnHidden>
      <Modal.Header title={t("title")} />
      <Modal.Content>
        <p className="mb-2">{t("intro")}</p>
        <ul className="mb-0">
          {changes.map((change) => (
            <li key={change}>{change}</li>
          ))}
        </ul>
      </Modal.Content>
      <Modal.Footer>
        <Button
          className="btn btn-outline"
          label={t("review")}
          onClick={onReview}
        />
        <Button
          className="btn btn-primary"
          label={t("confirm")}
          onClick={onConfirm}
        />
      </Modal.Footer>
    </Modal>
  );
};
