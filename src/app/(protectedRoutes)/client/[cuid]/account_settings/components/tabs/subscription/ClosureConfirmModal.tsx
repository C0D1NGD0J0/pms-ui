import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { subscriptionService } from "@services/subscription";
import { FormInput, Button, Modal } from "@components/FormElements";

interface ClosureConfirmModalProps {
  isOpen: boolean;
  cuid: string;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
  isLoading: boolean;
  companyName: string;
}

const WARNING_ICONS: Record<string, string> = {
  outstanding_payments: "bx-money",
  unpaid_vendor_invoices: "bx-receipt",
  security_deposits: "bx-shield",
  active_leases: "bx-file",
};

export function ClosureConfirmModal({
  isOpen,
  cuid,
  onClose,
  onConfirm,
  isLoading,
  companyName,
}: ClosureConfirmModalProps) {
  const [reason, setReason] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);

  const {
    data: preflight,
    isLoading: isPreflightLoading,
    error: preflightError,
  } = useQuery({
    queryKey: ["closure-preflight", cuid],
    queryFn: () => subscriptionService.closurePreflightCheck(cuid),
    enabled: isOpen && !!cuid,
    staleTime: 0,
  });

  const warnings = preflight?.warnings ?? [];
  const hasWarnings = warnings.length > 0;
  const isConfirmed =
    confirmText.toLowerCase() === companyName.toLowerCase() &&
    (!hasWarnings || acknowledged);

  useEffect(() => {
    if (!isOpen) {
      setReason("");
      setConfirmText("");
      setAcknowledged(false);
    }
  }, [isOpen]);

  const handleConfirm = () => {
    onConfirm(reason || undefined);
    setReason("");
    setConfirmText("");
    setAcknowledged(false);
  };

  const handleClose = () => {
    setReason("");
    setConfirmText("");
    setAcknowledged(false);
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

      {/* Pre-flight warnings */}
      {isPreflightLoading ? (
        <div className="settings-card__body">
          <Loading description="Running pre-closure checks..." size="regular" />
        </div>
      ) : preflightError ? (
        <div className="status-banner status-banner--danger">
          <Icon name="bx-error" className="icon" size="1.25rem" />
          <div className="status-banner__content">
            <strong>Could not verify account state.</strong>
            <p>Please try again or contact support.</p>
          </div>
        </div>
      ) : hasWarnings ? (
        <div className="status-banner status-banner--warning">
          <Icon name="bx-info-circle" className="icon" size="1.25rem" />
          <div className="status-banner__content">
            <strong>Please review before proceeding:</strong>
            <ul className="closure-confirm__list">
              {warnings.map((w: { type: string; message: string }) => (
                <li key={w.type}>
                  <Icon
                    name={WARNING_ICONS[w.type] || "bx-error"}
                    size="1rem"
                  />{" "}
                  {w.message}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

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
        {hasWarnings && !isPreflightLoading && (
          <div className="closure-confirm__field">
            <label className="checkbox-wrapper">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
              />
              <span className="checkbox-label-wrapper">
                <span className="checkbox-label">
                  I understand the financial implications listed above and wish
                  to proceed
                </span>
              </span>
            </label>
          </div>
        )}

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
          disabled={!isConfirmed || isLoading || isPreflightLoading}
          loading={isLoading}
          loadingText="Closing account..."
          icon={<Icon name="bx-trash" />}
        />
      </div>
    </Modal>
  );
}
