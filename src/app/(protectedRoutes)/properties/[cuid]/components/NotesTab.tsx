import React, { useState } from "react";
import { IPropertyNote } from "@interfaces/property.interface";
import { RichTextArea, Button, Modal } from "@components/FormElements";
import {
  ModalContent,
  ModalHeader,
  ModalFooter,
} from "@components/FormElements/Modal";

interface NotesTabProps {
  notes?: IPropertyNote[];
  onAddNote?: (noteText: string) => void;
  onEditNote?: (index: number, noteText: string) => void;
  onDeleteNote?: (index: number) => void;
  isLoading?: boolean;
}

export const NotesTab: React.FC<NotesTabProps> = ({
  notes = [],
  onAddNote,
  onEditNote,
  onDeleteNote,
  isLoading = false,
}) => {
  const [noteText, setNoteText] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deleteConfirmIndex, setDeleteConfirmIndex] = useState<number | null>(
    null
  );

  const handleAddNote = () => {
    if (noteText.trim() && onAddNote) {
      onAddNote(noteText.trim());
      setNoteText("");
    }
  };

  const handleStartEdit = (index: number, note: IPropertyNote) => {
    setEditingIndex(index);
    setNoteText(note.html || note.text);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveEdit = () => {
    if (noteText.trim() && onEditNote && editingIndex !== null) {
      onEditNote(editingIndex, noteText.trim());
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
    if (deleteConfirmIndex !== null && onDeleteNote) {
      onDeleteNote(deleteConfirmIndex);
      // Clear the input if we're deleting the note being edited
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
          placeholder={
            isEditMode ? "Edit your note here..." : "Enter your note here..."
          }
          rows={4}
          disabled={isLoading}
        />
        <div className="notes-input-actions">
          {isEditMode ? (
            <>
              <Button
                label="Save Changes"
                className="btn btn-primary"
                onClick={handleSaveEdit}
                disabled={!noteText.trim() || isLoading}
                icon={<i className="bx bx-check"></i>}
              />
              <Button
                label="Cancel"
                className="btn btn-outline"
                onClick={handleCancelEdit}
                disabled={isLoading}
                icon={<i className="bx bx-x"></i>}
              />
            </>
          ) : (
            <Button
              label="Add Note"
              className="btn btn-primary"
              onClick={handleAddNote}
              disabled={!noteText.trim() || isLoading}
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
                key={note._id || index}
                className={`note-card ${editingIndex === index ? "note-card--editing" : ""}`}
              >
                <div className="note-card-header">
                  <div className="note-card-meta">
                    <span className="note-card-author">{note.author.name}</span>
                    <span className="note-card-date">
                      {formatDate(note.createdAt)}
                    </span>
                    {note.updatedAt && (
                      <span className="note-card-edited">(edited)</span>
                    )}
                  </div>
                  <div className="note-card-actions">
                    <Button
                      label="Edit"
                      className="btn-sm btn-outline"
                      onClick={() => handleStartEdit(index, note)}
                      disabled={isLoading}
                      icon={<i className="bx bx-edit"></i>}
                    />
                    <Button
                      label="Delete"
                      className="btn-sm btn-outline-danger"
                      onClick={() => handleDeleteClick(index)}
                      disabled={isLoading}
                      icon={<i className="bx bx-trash"></i>}
                    />
                  </div>
                </div>
                <div
                  className="note-card-content"
                  dangerouslySetInnerHTML={{ __html: note.html || note.text }}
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

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteConfirmIndex !== null}
        onClose={handleCancelDelete}
        size="small"
      >
        <ModalHeader title="Delete Note" onClose={handleCancelDelete} />
        <ModalContent>
          <p>
            Are you sure you want to delete this note? This action cannot be
            undone.
          </p>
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
