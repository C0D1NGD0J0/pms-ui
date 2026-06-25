import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@components/FormElements";

interface SendForSignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  tenantName: string;
  coTenants?: Array<{ name: string; email: string }>;
  isLoading?: boolean;
}

export const SendForSignatureModal: React.FC<SendForSignatureModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  tenantName,
  coTenants = [],
  isLoading = false,
}) => {
  const t = useTranslations("leases");
  const tc = useTranslations("common.actions");
  const totalRecipients = 1 + coTenants.length;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium">
      <Modal.Header
        title={t("modals.sendForSignatureTitle")}
        onClose={onClose}
      />
      <Modal.Content>
        <div className="send-signature-info">
          <div className="info-icon">
            <Icon name="bx-envelope" />
          </div>
          <p className="info-text">
            This lease will be sent to the following{" "}
            {totalRecipients === 1 ? "recipient" : "recipients"} for electronic
            signature:
          </p>
        </div>

        <div className="recipients-list">
          <div className="recipient-item">
            <Icon name="bx-user-circle" />
            <div className="recipient-details">
              <strong>{tenantName}</strong>
              <span className="recipient-label">Primary Tenant</span>
            </div>
          </div>

          {coTenants.map((coTenant, idx) => (
            <div key={idx} className="recipient-item">
              <Icon name="bx-user" />
              <div className="recipient-details">
                <strong>{coTenant.name}</strong>
                <span className="recipient-label">
                  Co-Tenant • {coTenant.email}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="modal-notice">
          <Icon name="bx-info-circle" />
          <p>
            Each recipient will receive an email with a secure link to review
            and sign the lease agreement. You&apos;ll be notified once all
            signatures are collected.
          </p>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          type="button"
          label={tc("cancel")}
          className="btn-default"
          onClick={onClose}
          icon={<Icon name="bx-stop-circle" className="danger" />}
          disabled={isLoading}
        />
        <Button
          type="button"
          className="btn-primary"
          label={isLoading ? "Sending..." : t("sendForSignature")}
          icon={
            <i
              className={
                isLoading ? "bx bx-loader-alt bx-spin" : "bx bx-send ghost"
              }
            ></i>
          }
          onClick={onConfirm}
          disabled={isLoading}
        />
      </Modal.Footer>
    </Modal>
  );
};
