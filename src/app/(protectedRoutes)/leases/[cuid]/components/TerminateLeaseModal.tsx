import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { formatDate } from "@utils/dateFormatter";
import { TerminateLeasePayload } from "@interfaces/lease.interface";
import { dollarsToCents, formatCurrency } from "@utils/currencyMapper";
import {
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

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

// Mirrors the API's TerminateLeaseSchema limits for terminationReason
const TERMINATION_REASON_MIN_LENGTH = 10;
const TERMINATION_REASON_MAX_LENGTH = 500;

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
  const [terminationDate, setTerminationDate] = useState("");
  const [reason, setReason] = useState("");
  const [refundAmount, setRefundAmount] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [showRefundSection, setShowRefundSection] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!terminationDate) {
      newErrors.terminationDate = "Termination date is required";
    } else {
      const termDate = new Date(terminationDate);
      const startDate = new Date(leaseStartDate);
      const endDate = new Date(leaseEndDate);

      if (termDate < startDate || termDate > endDate) {
        newErrors.terminationDate =
          "Termination date must be between lease start and end dates";
      }
    }

    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      newErrors.reason = "Termination reason is required";
    } else if (trimmedReason.length < TERMINATION_REASON_MIN_LENGTH) {
      newErrors.reason = `Termination reason must be at least ${TERMINATION_REASON_MIN_LENGTH} characters`;
    } else if (trimmedReason.length > TERMINATION_REASON_MAX_LENGTH) {
      newErrors.reason = `Termination reason must be at most ${TERMINATION_REASON_MAX_LENGTH} characters`;
    }

    if (refundAmount && parseFloat(refundAmount) < 0) {
      newErrors.refundAmount = "Refund amount cannot be negative";
    }

    if (refundAmount && parseFloat(refundAmount) > securityDeposit / 100) {
      newErrors.refundAmount = "Refund amount cannot exceed security deposit";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      onConfirm({
        terminationDate,
        terminationReason: reason.trim(),
        refundAmount: refundAmount ? dollarsToCents(refundAmount) : undefined,
        notes: notes || undefined,
      });
    }
  };

  const handleClose = () => {
    setTerminationDate("");
    setReason("");
    setRefundAmount("");
    setNotes("");
    setShowRefundSection(false);
    setErrors({});
    setTouched({});
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium">
      <Modal.Header title={t("modals.terminateTitle")} onClose={handleClose} />
      <Modal.Content>
        <div className="modal-notice">
          <Icon name="bx-error-circle" />
          <p>
            Terminating a lease will change its status to &apos;terminated&apos;
            and trigger security deposit processing. This action cannot be
            undone.
          </p>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.terminationDate || "",
              touched: touched.terminationDate || false,
            }}
          >
            <FormLabel
              htmlFor="terminationDate"
              label="Termination Date"
              required
            />
            <FormInput
              type="date"
              name="terminationDate"
              id="terminationDate"
              value={terminationDate}
              onChange={(e) => {
                setTerminationDate(e.target.value);
                setTouched({ ...touched, terminationDate: true });
              }}
              min={leaseStartDate}
              max={leaseEndDate}
              disabled={isLoading}
              hasError={!!errors.terminationDate && touched.terminationDate}
            />
            <small className="field-hint">
              Must be between{" "}
              {formatDate(leaseStartDate, { displayFormat: "shortMonth" })} and{" "}
              {formatDate(leaseEndDate, { displayFormat: "shortMonth" })}
            </small>
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.reason || "",
              touched: touched.reason || false,
            }}
          >
            <FormLabel
              htmlFor="reason"
              label="Reason for Termination"
              required
            />
            <TextArea
              id="reason"
              name="reason"
              rows={4}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setTouched({ ...touched, reason: true });
              }}
              placeholder="Enter the reason for terminating this lease..."
              maxLength={TERMINATION_REASON_MAX_LENGTH}
              disabled={isLoading}
            />
          </FormField>
        </div>

        <Checkbox
          id="showRefund"
          name="showRefund"
          checked={showRefundSection}
          onChange={(e) => setShowRefundSection(e.target.checked)}
          label="Process Security Deposit Refund"
          disabled={isLoading}
        />

        {showRefundSection && (
          <div className="form-fields">
            <FormField
              error={{
                msg: errors.refundAmount || "",
                touched: touched.refundAmount || false,
              }}
            >
              <FormLabel
                htmlFor="refundAmount"
                label="Security Deposit Refund Amount"
              />
              <FormInput
                type="number"
                id="refundAmount"
                name="refundAmount"
                value={refundAmount}
                onChange={(e) => {
                  setRefundAmount(e.target.value);
                  setTouched({ ...touched, refundAmount: true });
                }}
                min="0"
                max={(securityDeposit / 100).toString()}
                step="0.01"
                placeholder="0.00"
                disabled={isLoading}
                hasError={!!errors.refundAmount && touched.refundAmount}
              />
              <small className="field-hint">
                Maximum refund: {formatCurrency(securityDeposit, currency)}
              </small>
            </FormField>
          </div>
        )}

        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="notes" label="Additional Notes (Optional)" />
            <TextArea
              id="notes"
              name="notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional notes about this termination..."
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
          label={isLoading ? "Terminating..." : t("terminateLease")}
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
