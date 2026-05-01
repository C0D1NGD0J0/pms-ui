import React from "react";
import { IPropertyNote } from "@interfaces/property.interface";
import { NotePanelItem, NotesPanel } from "@components/NotesPanel";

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
  const items: NotePanelItem[] = notes.map((note, i) => ({
    id: note._id || String(i),
    author: note.author.name,
    content: note.text,
    html: note.html,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  }));

  return (
    <NotesPanel
      notes={items}
      onAdd={(text, html) => onAddNote?.(html || text)}
      onEdit={(index, text, html) => onEditNote?.(index, html || text)}
      onDelete={(index) => onDeleteNote?.(index)}
      isLoading={isLoading}
    />
  );
};
