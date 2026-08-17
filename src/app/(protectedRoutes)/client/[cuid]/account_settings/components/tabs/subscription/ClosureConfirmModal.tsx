import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { FormInput, Button, Modal } from "@components/FormElements";

interface ClosureConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
  isLoading: boolean;
  companyName: string;
}

export function ClosureConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  companyName,
}: ClosureConfirmModalProps) {
  const [reason, setReason] = useState("");
  const [confirmText, setConfirmText] = useState("");

  const isConfirmed = confirmText.toLowerCase() === companyName.toLowerCase();

  const handleConfirm = () => {
    onConfirm(reason || undefined);
    setReason("");
    setConfirmText("");
  };

  const handleClose = () => {
    setReason("");
    setConfirmText("");
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Close Account">
      <div className="settings-card__body closure-confirm__hero">
        <Icon
          name="bx-error-circle"
          size="4rem"
          color="var(--danger-color)"
          className="closure-confirm__icon"
        />
        <h3 className="closure-confirm__title">This action is permanent</h3>
        <p className="closure-confirm__desc">
          Closing your account will immediately terminate all active leases,
          disconnect all staff and vendors, and suspend your account.
        </p>
      </div>

      <div className="status-banner status-banner--danger">
        <Icon name="bx-error" className="icon" size="1.25rem" />
        <div className="status-banner__content">
          <strong>What will happen:</strong>
          <ul className="closure-confirm__list">
            <li>All active leases will be terminated</li>
            <li>Move-out inspections will be auto-scheduled</li>
            <li>Security deposit refunds will be processed</li>
            <li>All tenants will be notified and deactivated</li>
            <li>All staff accounts will be set to read-only</li>
            <li>All vendors will be disconnected</li>
            <li>Your account will be suspended</li>
          </ul>
        </div>
      </div>

      <div className="settings-card__body">
        <div className="closure-confirm__field">
          <label className="form-label">Reason for closing (optional)</label>
          <FormInput
            name="reason"
            value={reason}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setReason(e.target.value)
            }
            placeholder="e.g., Sold properties, relocating..."
          />
        </div>

        <div>
          <label className="form-label">
            Type <strong>{companyName}</strong> to confirm
          </label>
          <FormInput
            name="confirmText"
            value={confirmText}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setConfirmText(e.target.value)
            }
            placeholder={companyName}
          />
        </div>
      </div>

      <div className="btn-group closure-confirm__actions">
        <Button
          label="Cancel"
          className="btn-outline"
          onClick={handleClose}
          disabled={isLoading}
          icon={<Icon name="bx-x" />}
        />
        <Button
          label="Close Account Permanently"
          className="btn-danger"
          onClick={handleConfirm}
          disabled={!isConfirmed || isLoading}
          loading={isLoading}
          loadingText="Closing account..."
          icon={<Icon name="bx-trash" />}
        />
      </div>
    </Modal>
  );
}
