import { useState } from "react";
import { Icon } from "@components/Icon";
import { Button, Modal } from "@components/FormElements";
import type { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";

interface ApproveInvoiceModalProps {
  isOpen: boolean;
  request: MaintenanceRequest;
  onClose: () => void;
  onSubmit: (isBillable: boolean) => void;
}

export function SRApproveInvoiceModal({
  isOpen,
  request,
  onClose,
  onSubmit,
}: ApproveInvoiceModalProps) {
  const [isBillable, setIsBillable] = useState(false);

  const handleClose = () => {
    setIsBillable(false);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="small" destroyOnHidden>
      <Modal.Header title="Approve Invoice" onClose={handleClose} />
      <Modal.Content>
        <p className="mr-modal-info">
          Approving this invoice will record it as a property expense and notify
          the vendor.
        </p>
        {request.tenantId && (
          <div className="mr-billable-toggle">
            <label className="mr-billable-toggle__label">
              <input
                type="checkbox"
                checked={isBillable}
                onChange={(e) => setIsBillable(e.target.checked)}
                className="mr-billable-toggle__input"
              />
              <span className="mr-billable-toggle__text">
                <strong>Bill to tenant</strong>
                <small>
                  Creates a pending charge for the tenant. A service fee will be
                  added based on your subscription plan.
                </small>
              </span>
            </label>
          </div>
        )}
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={handleClose}
        />
        <Button
          label="Approve Invoice"
          className="btn btn-primary"
          icon={<Icon name="bx-check" />}
          onClick={() => onSubmit(isBillable)}
        />
      </Modal.Footer>
    </Modal>
  );
}
