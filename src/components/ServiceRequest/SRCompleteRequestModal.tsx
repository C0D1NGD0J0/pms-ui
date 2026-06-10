import { useState } from "react";
import type { CompleteMaintenancePayload } from "@interfaces/maintenanceRequest.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

interface CompleteRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (p: CompleteMaintenancePayload) => void;
  title?: string;
}

export function SRCompleteRequestModal({
  isOpen,
  onClose,
  onSubmit,
  title = "Mark Request Complete",
}: CompleteRequestModalProps) {
  const [notes, setNotes] = useState("");
  const [actualCost, setActualCost] = useState("");
  const notesValid = notes.trim().length >= 10;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium" destroyOnHidden>
      <Modal.Header title={title} onClose={onClose} />
      <Modal.Content>
        <FormField>
          <FormLabel htmlFor="cr-notes" label="Completion Notes" required />
          <TextArea
            id="cr-notes"
            name="cr-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Describe the work completed, materials used, and any follow-up needed…"
            rows={5}
            className={notes.length > 0 && !notesValid ? "input-error" : ""}
          />
          {notes.length > 0 && !notesValid && (
            <span className="sr-field-error">
              Notes must be at least 10 characters
            </span>
          )}
        </FormField>
        <FormField>
          <FormLabel htmlFor="cr-cost" label="Actual Cost ($)" />
          <FormInput
            id="cr-cost"
            name="cr-cost"
            type="number"
            value={actualCost}
            onChange={(e) => setActualCost(e.target.value)}
            placeholder="0.00"
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button label="Cancel" className="btn btn-outline" onClick={onClose} />
        <Button
          label="Mark Complete"
          className="btn btn-primary"
          disabled={!notesValid}
          onClick={() => {
            if (!notesValid) return;
            onSubmit({
              completionNotes: notes.trim(),
              actualCost: actualCost ? parseFloat(actualCost) : undefined,
            });
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}
