"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { IInspectionNote } from "@interfaces/inspection.interface";
import { RichTextArea, FormField, Button } from "@components/FormElements";

interface InspectionNotesPanelProps {
  notes: IInspectionNote[];
  onAddNote: (note: string) => void;
  isSubmitting: boolean;
}

export function InspectionNotesPanel({
  notes,
  onAddNote,
  isSubmitting,
}: InspectionNotesPanelProps) {
  const [newNote, setNewNote] = useState("");

  const handleSubmit = () => {
    if (!newNote.trim()) return;
    onAddNote(newNote.trim());
    setNewNote("");
  };

  return (
    <div className="inspection-notes">
      <div className="inspection-notes__form">
        <FormField>
          <RichTextArea
            id="inspection-note"
            name="inspectionNote"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Add a note..."
            rows={2}
          />
        </FormField>
        <Button
          label="Add Note"
          className="btn btn-primary btn-sm"
          icon={<Icon name="bx-send" />}
          onClick={handleSubmit}
          disabled={!newNote.trim() || isSubmitting}
        />
      </div>

      {notes.length > 0 && (
        <div className="inspection-notes__list">
          {notes.map((note, idx) => (
            <div key={idx} className="inspection-notes__item">
              <div className="inspection-notes__item-header">
                <span className="inspection-notes__author">
                  <Icon name="bx-user" /> {note.author}
                </span>
                <span className="inspection-notes__date">
                  {new Date(note.timestamp).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="inspection-notes__text">{note.note}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
