import { Icon } from "@components/Icon";
import { Button, Modal } from "@components/FormElements";

interface SRFinalizeCompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
  hasNoInvoice: boolean;
}

export function SRFinalizeCompletionModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  hasNoInvoice,
}: SRFinalizeCompletionModalProps) {
  const handleClose = () => {
    if (isLoading) return;
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium" destroyOnHidden>
      <Modal.Header title="Finalize & Complete Request" onClose={handleClose} />
      <Modal.Content>
        <p>Completing this request will:</p>
        <ul>
          <li>Notify the tenant and assigned vendor by email</li>
          <li>Mark this service request as officially closed</li>
        </ul>
        {hasNoInvoice && (
          <div className="alert alert-warning mt-3">
            <Icon name="bx-info-circle" /> No invoice was submitted for this
            request. The billing cycle will remain open until an invoice is
            reviewed separately.
          </div>
        )}
        <p className="mt-3">Are you sure you want to proceed?</p>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={handleClose}
          disabled={isLoading}
        />
        <Button
          label="Yes, Complete Request"
          className="btn btn-success"
          onClick={onConfirm}
          loading={isLoading}
          loadingText="Completing..."
        />
      </Modal.Footer>
    </Modal>
  );
}
