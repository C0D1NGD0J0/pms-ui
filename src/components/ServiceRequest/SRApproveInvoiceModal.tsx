import { useState } from "react";
import { Icon } from "@components/Icon";
import { formatCurrency } from "@utils/currencyMapper";
import { Button, Modal } from "@components/FormElements";
import { ToggleListItem } from "@components/FormElements/ToggleListItem";
import type { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";

interface ApproveInvoiceModalProps {
  isOpen: boolean;
  request: MaintenanceRequest;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (options: { isBillable: boolean }) => void;
}

export function SRApproveInvoiceModal({
  isOpen,
  request,
  loading = false,
  onClose,
  onConfirm,
}: ApproveInvoiceModalProps) {
  const [isBillable, setIsBillable] = useState(request.isBillable ?? false);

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

        {request.tenantId && (
          <ToggleListItem
            name="isBillable"
            title="Bill Tenant"
            description="A pending charge will be created on the tenant's account."
            icon="bx-receipt"
            initialState={isBillable}
            onChange={setIsBillable}
            disabled={loading}
          />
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
          onClick={() => onConfirm({ isBillable })}
          disabled={loading}
        />
      </Modal.Footer>
    </Modal>
  );
}
