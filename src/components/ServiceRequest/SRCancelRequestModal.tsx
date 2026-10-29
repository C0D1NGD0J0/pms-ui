import { useState } from "react";
import type { CancelMaintenancePayload } from "@interfaces/maintenanceRequest.interface";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

interface CancelRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: CancelMaintenancePayload) => void;
  isSubmitting?: boolean;
}

export function SRCancelRequestModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}: CancelRequestModalProps) {
  const [reason, setReason] = useState("");

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="small" destroyOnHidden>
      <Modal.Header title="Cancel Request" onClose={handleClose} />
      <Modal.Content>
        <p className="mr-modal-warning">
          Are you sure you want to cancel this service request? This action
          cannot be undone.
        </p>
        <FormField>
          <FormLabel htmlFor="cancel-reason" label="Reason (optional)" />
          <TextArea
            id="cancel-reason"
            name="cancel-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Briefly explain why you are cancelling…"
            rows={3}
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Keep Request"
          className="btn btn-outline"
          onClick={handleClose}
          disabled={isSubmitting}
        />
        <Button
          label="Cancel Request"
          className="btn btn-danger"
          loading={isSubmitting}
          onClick={() => {
            onSubmit({ reason: reason.trim() || undefined });
            setReason("");
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}
