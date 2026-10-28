import { useState } from "react";
import type { AssignVendorPayload } from "@interfaces/maintenanceRequest.interface";
import {
  CustomDropdown,
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  Button,
  Modal,
} from "@components/FormElements";

interface AssignVendorModalProps {
  isOpen: boolean;
  currentVendorId?: string;
  vendorOptions: { value: string; label: string }[];
  onClose: () => void;
  onSubmit: (p: AssignVendorPayload) => void;
  isSubmitting?: boolean;
}

export function SRAssignVendorModal({
  isOpen,
  currentVendorId,
  vendorOptions,
  onClose,
  onSubmit,
  isSubmitting = false,
}: AssignVendorModalProps) {
  const [vendorId, setVendorId] = useState(currentVendorId ?? "");
  const [scheduledDate, setScheduledDate] = useState<string | null>(null);
  const [estimatedCost, setEstimatedCost] = useState("");

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium" destroyOnHidden>
      <Modal.Header title="Assign Vendor" onClose={handleClose} />
      <Modal.Content>
        <FormField>
          <FormLabel htmlFor="av-vendor" label="Vendor" required />
          <CustomDropdown
            id="av-vendor"
            options={vendorOptions}
            value={vendorId}
            onChange={setVendorId}
            placeholder="Select a vendor"
          />
        </FormField>
        <FormField>
          <FormLabel htmlFor="av-date" label="Scheduled Date" />
          <DatePicker
            id="av-date"
            name="av-date"
            value={scheduledDate}
            onChange={setScheduledDate}
            placeholder="Select date (optional)"
            disablePastDates
          />
        </FormField>
        <FormField>
          <FormLabel htmlFor="av-cost" label="Estimated Cost ($)" />
          <FormInput
            id="av-cost"
            name="av-cost"
            type="number"
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
            placeholder="0.00"
          />
        </FormField>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-outline"
          onClick={handleClose}
          disabled={isSubmitting}
        />
        <Button
          label="Assign"
          className="btn btn-primary"
          disabled={!vendorId}
          loading={isSubmitting}
          onClick={() => {
            if (!vendorId) return;
            onSubmit({
              vendorId,
              scheduledDate: scheduledDate ?? undefined,
              estimatedCost: estimatedCost
                ? parseFloat(estimatedCost)
                : undefined,
            });
          }}
        />
      </Modal.Footer>
    </Modal>
  );
}
