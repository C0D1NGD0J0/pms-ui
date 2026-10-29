"use client";
import React from "react";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@components/FormElements";

interface DiscardInvitationModalProps {
  isOpen: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
}

export const DiscardInvitationModal: React.FC<DiscardInvitationModalProps> = ({
  isOpen,
  onKeepEditing,
  onDiscard,
}) => {
  const t = useTranslations("users.invitePage.discard");

  return (
    <Modal isOpen={isOpen} onClose={onKeepEditing} size="small">
      <Modal.Header title={t("title")} onClose={onKeepEditing} />
      <Modal.Content>
        <div className="modal-body">
          <p>{t("message")}</p>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label={t("cancel")}
          className="btn-outline"
          onClick={onKeepEditing}
        />
        <Button
          label={t("confirm")}
          className="btn-danger"
          onClick={onDiscard}
        />
      </Modal.Footer>
    </Modal>
  );
};
