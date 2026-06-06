import { Icon } from "@components/Icon";
import { Button, Modal } from "@components/FormElements";
import { formatCurrency } from "@utils/currencyMapper";
import type { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";

interface ApproveInvoiceModalProps {
  isOpen: boolean;
  request: MaintenanceRequest;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function SRApproveInvoiceModal({
  isOpen,
  request,
  loading = false,
  onClose,
  onConfirm,
}: ApproveInvoiceModalProps) {
  const amount = request.invoice?.amountInCents
    ? formatCurrency(request.invoice.amountInCents, request.invoice.currency)
    : null;

  const handleClose = () => {
    if (loading) return;
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="small" destroyOnHidden>
      <Modal.Header title="Approve Invoice" onClose={handleClose} />
      <Modal.Content>
        <p className="mr-modal-info">
          {amount
            ? `Approve the ${amount} invoice for this service request. The vendor will be notified.`
            : "Approve this invoice. The vendor will be notified."}
        </p>
        {request.isBillable && request.tenantId && (
          <div className="mr-billable-notice">
            <Icon name="bx-info-circle" />
            <span>
              This request is marked as <strong>billable to tenant</strong>. A
              pending charge will be created on the tenant&apos;s account.
            </span>
          </div>
        )}
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={handleClose}
          disabled={loading}
        />
        <Button
          label={loading ? "Approving..." : "Approve Invoice"}
          className="btn btn-primary"
          icon={<Icon name={loading ? "bx-loader-alt bx-spin" : "bx-check"} />}
          onClick={onConfirm}
          disabled={loading}
        />
      </Modal.Footer>
    </Modal>
  );
}
