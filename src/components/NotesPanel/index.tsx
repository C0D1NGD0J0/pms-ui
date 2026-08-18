"use client";

import DOMPurify from "dompurify";
import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { RichTextArea, Button, Modal } from "@components/FormElements";
import {
  ModalContent,
  ModalHeader,
  ModalFooter,
} from "@components/FormElements/Modal";

export interface NotePanelItem {
  id: string;
  author: string;
  content: string;
  html?: string;
  createdAt: string;
  updatedAt?: string;
}

interface NotesPanelProps {
  notes: NotePanelItem[];
  onAdd: (text: string, html: string) => void;
  onEdit: (index: number, text: string, html: string) => void;
  onDelete: (index: number) => void;
  isLoading?: boolean;
}

export const NotesPanel: React.FC<NotesPanelProps> = ({
  notes,
  onAdd,
  onEdit,
  onDelete,
  isLoading = false,
}) => {
  const [noteText, setNoteText] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deleteConfirmIndex, setDeleteConfirmIndex] = useState<number | null>(
    null
  );

  const handleAddNote = () => {
    if (noteText.trim()) {
      onAdd(noteText.trim(), noteText.trim());
      setNoteText("");
    }
  };

  const handleStartEdit = (index: number, currentHtml: string) => {
    setEditingIndex(index);
    setNoteText(currentHtml);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveEdit = () => {
    if (noteText.trim() && editingIndex !== null) {
      onEdit(editingIndex, noteText.trim(), noteText.trim());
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
      onDelete(deleteConfirmIndex);
      if (editingIndex === deleteConfirmIndex) {
        setEditingIndex(null);
        setNoteText("");
      }
      setDeleteConfirmIndex(null);
    }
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
                icon={<Icon name="bx-check" />}
              />
              <Button
                label="Cancel"
                className="btn btn-outline"
                onClick={handleCancelEdit}
                disabled={isLoading}
                icon={<Icon name="bx-x" />}
              />
            </>
          ) : (
            <Button
              label="Add Note"
              className="btn btn-primary"
              onClick={handleAddNote}
              disabled={!noteText.trim() || isLoading}
              icon={<Icon name="bx-plus" />}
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
                key={note.id}
                className={`note-card ${editingIndex === index ? "note-card--editing" : ""}`}
              >
                <div className="note-card-header">
                  <div className="note-card-meta">
                    <span className="note-card-author">{note.author}</span>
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
                      onClick={() =>
                        handleStartEdit(index, note.html || note.content)
                      }
                      disabled={isLoading}
                      icon={<Icon name="bx-edit" />}
                    />
                    <Button
                      label="Delete"
                      className="btn-sm btn-outline-danger"
                      onClick={() => handleDeleteClick(index)}
                      disabled={isLoading}
                      icon={<Icon name="bx-trash" />}
                    />
                  </div>
                </div>
                <div
                  className="note-card-content"
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(note.html || note.content),
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="notes-empty-state">
          <Icon name="bx-note" />
          <p>No notes yet. Add your first note above.</p>
        </div>
      )}

      <Modal
        isOpen={deleteConfirmIndex !== null}
        onClose={() => setDeleteConfirmIndex(null)}
        size="small"
      >
        <ModalHeader
          title="Delete Note"
          onClose={() => setDeleteConfirmIndex(null)}
        />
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
            onClick={() => setDeleteConfirmIndex(null)}
            icon={<Icon name="bx-x" />}
          />
          <Button
            label="Delete"
            className="btn btn-danger"
            onClick={handleConfirmDelete}
            icon={<Icon name="bx-trash" />}
          />
        </ModalFooter>
      </Modal>
    </>
  );
};
