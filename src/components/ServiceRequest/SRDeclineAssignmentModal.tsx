import { useState } from "react";
import type { DeclineAssignmentPayload } from "@interfaces/maintenanceRequest.interface";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

interface DeclineAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: DeclineAssignmentPayload) => void;
}

export function SRDeclineAssignmentModal({
  isOpen,
  onClose,
  onSubmit,
}: DeclineAssignmentModalProps) {
  const [reason, setReason] = useState("");

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title="Decline Assignment" onClose={onClose} />
      <Modal.Content>
        <p className="mr-modal-warning">
          Are you sure you want to decline this assignment? The request will
          return to unassigned.
        </p>
        <FormField>
          <FormLabel htmlFor="decline-reason" label="Reason (optional)" />
          <TextArea
            id="decline-reason"
            name="decline-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Briefly explain why you are declining…"
            rows={3}
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Keep Assignment"
          className="btn btn-outline"
          onClick={onClose}
        />
        <Button
          label="Decline Assignment"
          className="btn btn-danger"
          onClick={() => {
            onSubmit({ reason: reason.trim() || undefined });
            setReason("");
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}
