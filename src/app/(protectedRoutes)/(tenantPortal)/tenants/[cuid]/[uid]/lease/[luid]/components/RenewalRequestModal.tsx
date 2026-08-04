import { Icon } from "@components/Icon";
import React, { useState } from "react";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Select,
  Modal,
} from "@components/FormElements";

const termOptions = [
  { label: "6 Months", value: "6" },
  { label: "12 Months", value: "12" },
  { label: "18 Months", value: "18" },
  { label: "24 Months", value: "24" },
  { label: "36 Months", value: "36" },
];

interface RenewalRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { requestedTermMonths: number; message?: string }) => void;
  isSubmitting?: boolean;
}

export const RenewalRequestModal: React.FC<RenewalRequestModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}) => {
  const [requestedTerm, setRequestedTerm] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!requestedTerm) {
      newErrors.requestedTerm = "Requested term is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    setTouched({ requestedTerm: true, message: true });
    if (validateForm()) {
      onSubmit({
        requestedTermMonths: Number(requestedTerm),
        message: message.trim() || undefined,
      });
    }
  };

  const handleClose = () => {
    setRequestedTerm("");
    setMessage("");
    setErrors({});
    setTouched({});
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium">
      <Modal.Header title="Request Lease Renewal" onClose={handleClose} />
      <Modal.Content>
        <div className="modal-notice">
          <Icon name="bx-info-circle" />
          <p>
            You are requesting to renew your lease. Your property manager will
            review this request and respond.
          </p>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.requestedTerm || "",
              touched: touched.requestedTerm || false,
            }}
          >
            <FormLabel
              htmlFor="renewal-requested-term"
              label="Requested Term"
              required
            />
            <Select
              id="renewal-requested-term"
              name="requestedTermMonths"
              value={requestedTerm}
              options={termOptions}
              onChange={(
                val: string | React.ChangeEvent<HTMLSelectElement>
              ) => {
                const value = typeof val === "string" ? val : val.target.value;
                setRequestedTerm(value);
                setTouched({ ...touched, requestedTerm: true });
              }}
              placeholder="Select term length..."
              disabled={isSubmitting}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.message || "",
              touched: touched.message || false,
            }}
          >
            <FormLabel htmlFor="renewal-message" label="Message" />
            <TextArea
              id="renewal-message"
              name="message"
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setTouched({ ...touched, message: true });
              }}
              placeholder="Any additional details for your property manager..."
              rows={4}
              disabled={isSubmitting}
            />
          </FormField>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          type="button"
          label="Cancel"
          className="btn-default"
          onClick={handleClose}
          icon={<Icon name="bx-x" />}
          disabled={isSubmitting}
        />
        <Button
          type="button"
          className="btn-primary"
          label={isSubmitting ? "Submitting..." : "Submit Renewal Request"}
          icon={
            <Icon name={isSubmitting ? "bx-loader-alt bx-spin" : "bx-send"} />
          }
          onClick={handleSubmit}
          disabled={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
};
