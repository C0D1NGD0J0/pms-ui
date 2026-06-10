import React from "react";
import { useAuth } from "@store/index";
import { stripHTML } from "@utils/helpers";
import { UseFormReturnType } from "@mantine/form";
import { NotePanelItem, NotesPanel } from "@components/NotesPanel";
import { LeaseFormValues, InternalNote } from "@interfaces/lease.interface";

interface LeaseNotesTabProps {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
}

export const LeaseNotesTab: React.FC<LeaseNotesTabProps> = ({ leaseForm }) => {
  const { user } = useAuth();

  const notes = Array.isArray(leaseForm.values.internalNotes)
    ? leaseForm.values.internalNotes
    : [];

  const items: NotePanelItem[] = notes.map((note, i) => ({
    id: note.authorId || String(i),
    author: note.author,
    content: note.note,
    html: note.html,
    createdAt: note.timestamp,
  }));

  const handleAdd = (text: string, html: string) => {
    if (!user) return;
    const newNote: InternalNote = {
      note: stripHTML(html),
      html,
      author: user.displayName || user.email || "Unknown User",
      authorId: user.uid || "unknown",
      timestamp: new Date().toISOString(),
    };
    leaseForm.setFieldValue("internalNotes", [...notes, newNote]);
  };

  const handleEdit = (index: number, text: string, html: string) => {
    const updatedNotes = [...notes];
    updatedNotes[index] = {
      ...updatedNotes[index],
      note: stripHTML(html),
      html,
    };
    leaseForm.setFieldValue("internalNotes", updatedNotes);
  };

  const handleDelete = (index: number) => {
    leaseForm.setFieldValue(
      "internalNotes",
      notes.filter((_, idx) => idx !== index)
    );
  };

  return (
    <NotesPanel
      notes={items}
      onAdd={handleAdd}
      onEdit={handleEdit}
      onDelete={handleDelete}
    />
  );
};
