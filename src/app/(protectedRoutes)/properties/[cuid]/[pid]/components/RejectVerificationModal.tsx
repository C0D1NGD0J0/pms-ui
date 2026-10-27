"use client";
import React, { useEffect, useState } from "react";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

const REASON_MAX_LENGTH = 500; // matches the API's verificationDetails.rejectionReason

interface RejectVerificationModalProps {
  isOpen: boolean;
  propertyName?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export const RejectVerificationModal: React.FC<
  RejectVerificationModalProps
> = ({ isOpen, propertyName, isSubmitting, onClose, onConfirm }) => {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!isOpen) setReason("");
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium">
      <Modal.Header title="Reject Ownership Verification" onClose={onClose} />
      <Modal.Content>
        <div className="modal-body">
          <p>
            <strong>{propertyName}</strong> will stay blocked from leases and
            rent collection until it&apos;s verified.
          </p>
          <FormField>
            <FormLabel htmlFor="rejectionReason" label="Reason" required />
            <TextArea
              id="rejectionReason"
              name="rejectionReason"
              value={reason}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setReason(e.target.value.slice(0, REASON_MAX_LENGTH))
              }
              placeholder="e.g. The deed doesn't match the owner on file"
              rows={4}
              required
            />
          </FormField>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button label="Cancel" className="btn-outline" onClick={onClose} />
        <Button
          label={isSubmitting ? "Rejecting..." : "Reject Verification"}
          className="btn-danger"
          onClick={() => onConfirm(reason.trim())}
          disabled={!reason.trim() || isSubmitting}
          loading={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
};
