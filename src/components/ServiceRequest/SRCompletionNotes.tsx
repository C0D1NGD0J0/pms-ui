import React from "react";
import { PM_ROLES } from "@hooks/permissionHOCs";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import type { UserRole } from "@interfaces/common.interface";
import type { MRCompletionNote } from "@interfaces/maintenanceRequest.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

export interface SRCompletionNotesProps {
  notes: MRCompletionNote[];
  actualCost?: number;
  currency?: string;
  userRole?: UserRole;
}

export function SRCompletionNotes({
  notes,
  actualCost,
  currency,
  userRole,
}: SRCompletionNotesProps) {
  const isPMRole =
    !userRole || PM_ROLES.includes(userRole as (typeof PM_ROLES)[number]);
  if (notes.length === 0) return null;

  return (
    <PanelsWrapper>
      <Panel variant="alt-2">
        <PanelHeader header={{ title: "Completion Notes" }} />
        <PanelContent>
          <div className="mr-panel-body">
            {notes.map((note) => (
              <div
                key={note._id ?? note.createdAt}
                className="mr-completion-note"
              >
                <p>{note.note}</p>
                <small>
                  {note.author} · {fmtDate(note.createdAt)}
                </small>
              </div>
            ))}
            {isPMRole && actualCost !== undefined && (
              <div className="info-grid">
                <div className="info-row">
                  <span className="info-label">Actual Cost</span>
                  <span className="info-value info-value--highlight">
                    {formatCurrency(actualCost, currency)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
}
