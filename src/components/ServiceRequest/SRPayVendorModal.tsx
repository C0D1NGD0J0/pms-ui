import { Icon } from "@components/Icon";
import { formatCurrency } from "@utils/currencyMapper";
import { Button, Modal } from "@components/FormElements";

interface PayVendorModalProps {
  isOpen: boolean;
  amountInCents?: number;
  currency?: string;
  vendorName?: string;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function SRPayVendorModal({
  isOpen,
  amountInCents,
  currency,
  vendorName,
  isLoading,
  onClose,
  onConfirm,
}: PayVendorModalProps) {
  const handleClose = () => {
    if (isLoading) return;
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="small" destroyOnHidden>
      <Modal.Header title="Pay Vendor" onClose={handleClose} />
      <Modal.Content>
        <p>
          Transfer{" "}
          <strong>
            {amountInCents != null
              ? formatCurrency(amountInCents, currency ?? "usd")
              : "—"}
          </strong>{" "}
          to <strong>{vendorName ?? "the assigned vendor"}</strong>?
        </p>
        <p className="mr-invoice-note">
          This will initiate a Stripe transfer from your Connect account to the
          vendor&apos;s payout account. The action cannot be undone.
        </p>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={handleClose}
          disabled={isLoading}
        />
        <Button
          label={isLoading ? "Processing…" : "Confirm & Pay"}
          className="btn btn-primary"
          icon={<Icon name="bx-transfer" />}
          disabled={isLoading}
          onClick={onConfirm}
        />
      </Modal.Footer>
    </Modal>
  );
}
