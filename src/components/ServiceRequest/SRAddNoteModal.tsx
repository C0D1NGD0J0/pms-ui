import { useState } from "react";
import { TextArea, Button, Modal } from "@components/FormElements";

interface SRAddNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (text: string) => void;
  description?: string;
  isSubmitting?: boolean;
}

export function SRAddNoteModal({
  isOpen,
  onClose,
  onSubmit,
  description = "Notes are visible to your property manager and the assigned vendor.",
  isSubmitting = false,
}: SRAddNoteModalProps) {
  const [noteText, setNoteText] = useState("");

  const handleClose = () => {
    if (isSubmitting) return;
    setNoteText("");
    onClose();
  };

  const handleSubmit = () => {
    if (!noteText.trim() || isSubmitting) return;
    onSubmit(noteText.trim());
    setNoteText("");
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="small" destroyOnHidden>
      <Modal.Header title="Add Note" onClose={handleClose} />
      <Modal.Content>
        <p className="modal-body-text">{description}</p>
        <TextArea
          id="sr-add-note-text"
          name="sr-add-note-text"
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="Enter your note or question…"
          rows={4}
        />
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={handleClose}
          disabled={isSubmitting}
        />
        <Button
          label="Post Note"
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={!noteText.trim()}
          loading={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
}
