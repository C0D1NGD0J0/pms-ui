"use client";
import { addDays } from "date-fns";
import React, { useEffect, useState } from "react";
import { toDateInputString } from "@utils/dateFormatter";
import {
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

const DEFAULT_GRACE_DAYS = 30;

interface GrantGracePeriodModalProps {
  isOpen: boolean;
  propertyName?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (expiresAt: string, notes?: string) => void;
}

/** The grace period lasts through the chosen day, in the user's timezone. */
const endOfDayIso = (dateInput: string) =>
  new Date(`${dateInput}T23:59:59`).toISOString();

export const GrantGracePeriodModal: React.FC<GrantGracePeriodModalProps> = ({
  isOpen,
  propertyName,
  isSubmitting,
  onClose,
  onConfirm,
}) => {
  const defaultExpiry = () =>
    toDateInputString(addDays(new Date(), DEFAULT_GRACE_DAYS));
  const [expiresOn, setExpiresOn] = useState(defaultExpiry);
  const [notes, setNotes] = useState("");
  const tomorrow = toDateInputString(addDays(new Date(), 1));

  useEffect(() => {
    if (!isOpen) {
      setExpiresOn(defaultExpiry());
      setNotes("");
    }
  }, [isOpen]);

  const isValidDate = !!expiresOn && expiresOn >= tomorrow;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium">
      <Modal.Header title="Grant Verification Grace Period" onClose={onClose} />
      <Modal.Content>
        <div className="modal-body">
          <p>
            <strong>{propertyName}</strong> can be leased and collect rent until
            the date below while its ownership documents are reviewed.
          </p>
          <FormField>
            <FormLabel
              htmlFor="graceExpiresOn"
              label="Grace period ends"
              required
            />
            <FormInput
              type="date"
              id="graceExpiresOn"
              name="graceExpiresOn"
              value={expiresOn}
              min={tomorrow}
              onChange={(e) => setExpiresOn(e.target.value)}
              hasError={!isValidDate}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="graceNotes" label="Notes (optional)" />
            <TextArea
              id="graceNotes"
              name="graceNotes"
              value={notes}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setNotes(e.target.value)
              }
              placeholder="e.g. Owner is sending the updated deed"
              rows={3}
            />
          </FormField>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button label="Cancel" className="btn-outline" onClick={onClose} />
        <Button
          label={isSubmitting ? "Granting..." : "Grant Grace Period"}
          className="btn-primary"
          onClick={() =>
            onConfirm(endOfDayIso(expiresOn), notes.trim() || undefined)
          }
          disabled={!isValidDate || isSubmitting}
          loading={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
};
