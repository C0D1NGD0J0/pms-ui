import { formatDate } from "@utils/dateFormatter";
import { Button, Modal } from "@components/FormElements";

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

export interface SRNoteDisplayItem {
  authorName: string;
  roleLabel: string;
  content: string;
  createdAt: string;
}

interface SRViewNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  note: SRNoteDisplayItem | null;
}

export function SRViewNoteModal({
  isOpen,
  onClose,
  note,
}: SRViewNoteModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title="Note" onClose={onClose} />
      <Modal.Content>
        {note && (
          <div className="tsr-view-note">
            <div className="tsr-view-note__header">
              <div className="tsr-view-note__from">
                <span className="tsr-view-note__author">{note.authorName}</span>
                <span className="tsr-note-role">{note.roleLabel}</span>
              </div>
              <time className="tsr-view-note__date">
                {fmtDate(note.createdAt)}
              </time>
            </div>
            <p className="tsr-view-note__body">{note.content}</p>
          </div>
        )}
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Close"
          className="btn btn-outline"
          onClick={onClose}
        />
      </Modal.Footer>
    </Modal>
  );
}
