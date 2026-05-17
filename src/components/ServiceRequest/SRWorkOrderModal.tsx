import { Button, Modal } from "@components/FormElements";
import type { MRWorkOrder } from "@interfaces/maintenanceRequest.interface";

import { SRWorkOrderReadOnly } from "./SRWorkOrderReadOnly";

interface SRWorkOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrder: MRWorkOrder | null | undefined;
}

export function SRWorkOrderModal({
  isOpen,
  onClose,
  workOrder,
}: SRWorkOrderModalProps) {
  if (!workOrder) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium" destroyOnHidden>
      <Modal.Header title="Work Order Details" onClose={onClose} />
      <Modal.Content>
        <SRWorkOrderReadOnly workOrder={workOrder} onClose={onClose} />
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
