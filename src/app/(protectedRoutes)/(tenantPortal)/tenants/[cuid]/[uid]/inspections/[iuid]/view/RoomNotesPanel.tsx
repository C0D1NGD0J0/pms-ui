import { Icon } from "@components/Icon";
import { InspectionNotesPanel } from "@components/Inspection";
import { IInspection } from "@interfaces/inspection.interface";

interface RoomNotesPanelProps {
  inspection: IInspection;
  onAddNote: (note: string, onSuccess?: () => void) => void;
  isSubmitting: boolean;
}

export function RoomNotesPanel({
  inspection,
  onAddNote,
  isSubmitting,
}: RoomNotesPanelProps) {
  return (
    <div className="inspection-room-detail">
      <div className="inspection-room-detail__header">
        <h3 className="inspection-room-detail__title">
          <Icon name="bx-note" size={20} />
          Notes
        </h3>
      </div>
      <div className="inspection-room-detail__body">
        <InspectionNotesPanel
          notes={inspection.notes || []}
          onAddNote={onAddNote}
          isSubmitting={isSubmitting}
        />
      </div>
    </div>
  );
}
