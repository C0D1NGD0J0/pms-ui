import { useState } from "react";
import type { RejectInvoicePayload } from "@interfaces/maintenanceRequest.interface";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

interface RejectInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: RejectInvoicePayload) => void;
  isSubmitting?: boolean;
}

export function SRRejectInvoiceModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}: RejectInvoiceModalProps) {
  const [reason, setReason] = useState("");
  const isValid = reason.trim().length >= 5;

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="small" destroyOnHidden>
      <Modal.Header title="Reject Invoice" onClose={handleClose} />
      <Modal.Content>
        <FormField>
          <FormLabel
            htmlFor="reject-reason"
            label="Rejection Reason"
            required
          />
          <TextArea
            id="reject-reason"
            name="reject-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why this invoice is being rejected…"
            rows={4}
            className={reason.length > 0 && !isValid ? "input-error" : ""}
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={handleClose}
          disabled={isSubmitting}
        />
        <Button
          label="Reject Invoice"
          className="btn btn-danger"
          disabled={!isValid}
          loading={isSubmitting}
          onClick={() => {
            onSubmit({ rejectionReason: reason.trim() });
            setReason("");
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}
