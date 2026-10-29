"use client";
import React, { useEffect, useState } from "react";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

const NOTES_MAX_LENGTH = 500; // matches the API's verificationDetails.notes

interface VerifyPropertyModalProps {
  isOpen: boolean;
  propertyName?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (notes?: string) => void;
}

export const VerifyPropertyModal: React.FC<VerifyPropertyModalProps> = ({
  isOpen,
  propertyName,
  isSubmitting,
  onClose,
  onConfirm,
}) => {
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!isOpen) setNotes("");
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium">
      <Modal.Header title="Verify Property Ownership" onClose={onClose} />
      <Modal.Content>
        <div className="modal-body">
          <p>
            Confirm you&apos;ve checked the ownership documents for{" "}
            <strong>{propertyName}</strong>. Verified properties can be leased
            and collect rent.
          </p>
          <FormField>
            <FormLabel htmlFor="verificationNotes" label="Notes (optional)" />
            <TextArea
              id="verificationNotes"
              name="verificationNotes"
              value={notes}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setNotes(e.target.value.slice(0, NOTES_MAX_LENGTH))
              }
              placeholder="e.g. Deed and tax bill match the owner on file"
              rows={3}
            />
          </FormField>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button label="Cancel" className="btn-outline" onClick={onClose} />
        <Button
          label={isSubmitting ? "Verifying..." : "Verify Property"}
          className="btn-primary"
          onClick={() => onConfirm(notes.trim() || undefined)}
          disabled={isSubmitting}
          loading={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
};
