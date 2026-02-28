import React, { useState } from "react";
import { Button, TextArea } from "@components/FormElements";
import { IPropertyNote } from "@interfaces/property.interface";

interface NotesTabProps {
  notes?: IPropertyNote[];
  onAddNote?: (noteText: string) => void;
  isLoading?: boolean;
}

export const NotesTab: React.FC<NotesTabProps> = ({
  notes = [],
  onAddNote,
  isLoading = false,
}) => {
  const [newNoteText, setNewNoteText] = useState("");

  const handleAddNote = () => {
    if (newNoteText.trim() && onAddNote) {
      onAddNote(newNoteText.trim());
      setNewNoteText("");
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

  return (
    <>
      <h3 className="section-title">Property Notes</h3>

      <div style={{ marginBottom: "2rem" }}>
        <TextArea
          name="newNote"
          label="Add New Note"
          value={newNoteText}
          onChange={(e) => setNewNoteText(e.target.value)}
          placeholder="Enter your note here..."
          rows={4}
          disabled={isLoading}
        />
        <div style={{ marginTop: "1rem" }}>
          <Button
            label="Add Note"
            className="btn btn-primary"
            onClick={handleAddNote}
            disabled={!newNoteText.trim() || isLoading}
            icon={<i className="bx bx-plus"></i>}
          />
        </div>
      </div>

      {notes.length > 0 ? (
        <div>
          <h3 className="section-title">Previous Notes</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {notes.map((note, index) => (
              <div
                key={note._id || index}
                style={{
                  padding: "1rem",
                  border: "1px solid var(--border-color)",
                  borderRadius: "4px",
                  backgroundColor: "var(--bg-secondary)",
                }}
              >
                <div style={{ marginBottom: "0.5rem" }}>
                  <strong>{note.author.name}</strong>
                  <span style={{ color: "var(--text-muted)", marginLeft: "0.5rem" }}>
                    {formatDate(note.createdAt)}
                  </span>
                </div>
                <div style={{ whiteSpace: "pre-wrap" }}>{note.text}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)" }}>
          <i className="bx bx-note" style={{ fontSize: "3rem", marginBottom: "1rem", display: "block" }}></i>
          <p>No notes yet. Add your first note above.</p>
        </div>
      )}
    </>
  );
};
