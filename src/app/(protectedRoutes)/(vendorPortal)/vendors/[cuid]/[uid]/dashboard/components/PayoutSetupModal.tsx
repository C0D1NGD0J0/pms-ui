"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@components/FormElements";

interface PayoutSetupModalProps {
  isOpen: boolean;
  isInitiating: boolean;
  onClose: () => void;
  onSetup: () => void;
  isBankTransfer?: boolean;
}

export const PayoutSetupModal: React.FC<PayoutSetupModalProps> = ({
  isOpen,
  isInitiating,
  onClose,
  onSetup,
  isBankTransfer = false,
}) => {
  const t = useTranslations("vendorPortal.payoutSetup.bankTransfer");
  if (isBankTransfer) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} size="small">
        <Modal.Header title="Set Up Payout Account" onClose={onClose} />
        <Modal.Content>
          <div className="payout-setup-modal">
            <div className="payout-setup-modal__icon">
              <Icon name="bx-building-house" />
            </div>
            <p className="payout-setup-modal__description">
              {t("description")}
            </p>
            <p className="payout-setup-modal__note">{t("note")}</p>
          </div>
        </Modal.Content>
        <Modal.Footer>
          <Button
            className="btn btn-default"
            label="Cancel"
            onClick={onClose}
          />
          <Button
            className="btn btn-primary"
            label={t("action")}
            loading={isInitiating}
            icon={<Icon name="bx-right-arrow-alt" />}
            iconPosition="right"
            onClick={onSetup}
          />
        </Modal.Footer>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small">
      <Modal.Header title="Set Up Payout Account" onClose={onClose} />
      <Modal.Content>
        <div className="payout-setup-modal">
          <div className="payout-setup-modal__icon">
            <Icon name="bx-credit-card" />
          </div>
          <p className="payout-setup-modal__description">
            To receive payments for completed jobs, you need to complete a quick
            identity verification with our payment provider.
          </p>
          <ul className="payout-setup-modal__checklist">
            <li>
              <Icon name="bx-check-circle" />
              <span>Business or personal information</span>
            </li>
            <li>
              <Icon name="bx-check-circle" />
              <span>Bank account details</span>
            </li>
            <li>
              <Icon name="bx-check-circle" />
              <span>Identity verification</span>
            </li>
          </ul>
          <p className="payout-setup-modal__note">
            This typically takes a few minutes. You&apos;ll be redirected to a
            secure page to complete the process.
          </p>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          className="btn btn-default"
          label="Cancel"
          onClick={onClose}
          disabled={isInitiating}
        />
        <Button
          className="btn btn-primary"
          label="Complete Setup"
          loadingText="Connecting..."
          loading={isInitiating}
          icon={<Icon name="bx-right-arrow-alt" />}
          iconPosition="right"
          onClick={onSetup}
        />
      </Modal.Footer>
    </Modal>
  );
};

PayoutSetupModal.displayName = "PayoutSetupModal";
