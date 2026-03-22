import { useAuth } from "@store/index";
import React, { useState } from "react";
import { stripHTML } from "@utils/helpers";
import { UseFormReturnType } from "@mantine/form";
import { RichTextArea, Button, Modal } from "@components/FormElements";
import { LeaseFormValues, InternalNote } from "@interfaces/lease.interface";
import { ModalContent, ModalHeader, ModalFooter } from "@components/FormElements/Modal";

interface LeaseNotesTabProps {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
}

export const LeaseNotesTab: React.FC<LeaseNotesTabProps> = ({ leaseForm }) => {
  const { user } = useAuth();
  const [noteText, setNoteText] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deleteConfirmIndex, setDeleteConfirmIndex] = useState<number | null>(null);

  const notes = Array.isArray(leaseForm.values.internalNotes)
    ? leaseForm.values.internalNotes
    : [];

  const handleAddNote = () => {
    if (noteText.trim() && user) {
      const newNote: InternalNote = {
        note: stripHTML(noteText),
        html: noteText,
        author: user.displayName || user.email || "Unknown User",
        authorId: user.uid || "unknown",
        timestamp: new Date().toISOString(),
      };
      const updatedNotes = [...notes, newNote];
      leaseForm.setFieldValue("internalNotes", updatedNotes);
      setNoteText("");
    }
  };

  const handleStartEdit = (index: number, currentHtml: string) => {
    setEditingIndex(index);
    setNoteText(currentHtml);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveEdit = () => {
    if (noteText.trim() && editingIndex !== null) {
      const updatedNotes = [...notes];
      updatedNotes[editingIndex] = {
        ...updatedNotes[editingIndex],
        note: stripHTML(noteText),
        html: noteText,
      };
      leaseForm.setFieldValue("internalNotes", updatedNotes);
      setEditingIndex(null);
      setNoteText("");
    }
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setNoteText("");
  };

  const handleDeleteClick = (index: number) => {
    setDeleteConfirmIndex(index);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmIndex !== null) {
      const updatedNotes = notes.filter((_, idx) => idx !== deleteConfirmIndex);
      leaseForm.setFieldValue("internalNotes", updatedNotes);

      if (editingIndex === deleteConfirmIndex) {
        setEditingIndex(null);
        setNoteText("");
      }
      setDeleteConfirmIndex(null);
    }
  };

  const handleCancelDelete = () => {
    setDeleteConfirmIndex(null);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isEditMode = editingIndex !== null;

  return (
    <>
      <div className="notes-container">
        <RichTextArea
          name="noteInput"
          label={isEditMode ? "Edit Note" : "Add New Note"}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder={isEditMode ? "Edit your note here..." : "Enter your note here..."}
          rows={4}
        />
        <div className="notes-input-actions">
          {isEditMode ? (
            <>
              <Button
                label="Save Changes"
                className="btn btn-primary"
                onClick={handleSaveEdit}
                disabled={!noteText.trim()}
                icon={<i className="bx bx-check"></i>}
              />
              <Button
                label="Cancel"
                className="btn btn-outline"
                onClick={handleCancelEdit}
                icon={<i className="bx bx-x"></i>}
              />
            </>
          ) : (
            <Button
              label="Add Note"
              className="btn btn-primary"
              onClick={handleAddNote}
              disabled={!noteText.trim()}
              icon={<i className="bx bx-plus"></i>}
            />
          )}
        </div>
      </div>

      {notes.length > 0 ? (
        <div>
          <h3 className="section-title">Previous Notes</h3>
          <div className="notes-list">
            {notes.map((note, index) => (
              <div
                key={index}
                className={`note-card ${editingIndex === index ? "note-card--editing" : ""}`}
              >
                <div className="note-card-header">
                  <div className="note-card-meta">
                    <span className="note-card-author">{note.author}</span>
                    <span className="note-card-date">
                      {formatDate(note.timestamp)}
                    </span>
                  </div>
                  <div className="note-card-actions">
                    <Button
                      label="Edit"
                      className="btn-sm btn-outline"
                      onClick={() => handleStartEdit(index, note.html || note.note)}
                      icon={<i className="bx bx-edit"></i>}
                    />
                    <Button
                      label="Delete"
                      className="btn-sm btn-outline-danger"
                      onClick={() => handleDeleteClick(index)}
                      icon={<i className="bx bx-trash"></i>}
                    />
                  </div>
                </div>
                <div
                  className="note-card-content"
                  dangerouslySetInnerHTML={{ __html: note.html || note.note }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="notes-empty-state">
          <i className="bx bx-note"></i>
          <p>No notes yet. Add your first note above.</p>
        </div>
      )}

      <Modal isOpen={deleteConfirmIndex !== null} onClose={handleCancelDelete} size="small">
        <ModalHeader title="Delete Note" onClose={handleCancelDelete} />
        <ModalContent>
          <p>Are you sure you want to delete this note? This action cannot be undone.</p>
        </ModalContent>
        <ModalFooter>
          <Button
            label="Cancel"
            className="btn btn-outline"
            onClick={handleCancelDelete}
            icon={<i className="bx bx-x"></i>}
          />
          <Button
            label="Delete"
            className="btn btn-danger"
            onClick={handleConfirmDelete}
            icon={<i className="bx bx-trash"></i>}
          />
        </ModalFooter>
      </Modal>
    </>
  );
};
