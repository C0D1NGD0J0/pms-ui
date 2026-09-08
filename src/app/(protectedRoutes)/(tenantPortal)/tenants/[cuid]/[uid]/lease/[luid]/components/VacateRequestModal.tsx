import { addMonths } from "date-fns";
import { Icon } from "@components/Icon";
import React, { useState, useMemo } from "react";
import { toDateInputString } from "@utils/dateFormatter";
import { DatePicker } from "@components/FormElements/DatePicker";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

interface VacateRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { requestedMoveOutDate: string; reason: string }) => void;
  isSubmitting?: boolean;
}

export const VacateRequestModal: React.FC<VacateRequestModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}) => {
  const [moveOutDate, setMoveOutDate] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const minDateStr = useMemo(
    () => toDateInputString(addMonths(new Date(), 1)),
    []
  );

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!moveOutDate) {
      newErrors.moveOutDate = "Move-out date is required";
    } else if (moveOutDate < minDateStr) {
      newErrors.moveOutDate = "Must be at least 1 month from today";
    }

    if (!reason.trim()) {
      newErrors.reason = "Reason is required";
    } else if (reason.trim().length < 10) {
      newErrors.reason = "Please provide at least 10 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    setTouched({ moveOutDate: true, reason: true });
    if (validateForm()) {
      onSubmit({ requestedMoveOutDate: moveOutDate, reason });
    }
  };

  const handleClose = () => {
    setMoveOutDate("");
    setReason("");
    setErrors({});
    setTouched({});
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium">
      <Modal.Header title="Request to Vacate" onClose={handleClose} />
      <Modal.Content>
        <div className="modal-notice">
          <Icon name="bx-info-circle" />
          <p>
            You are requesting to end your lease early. Your property manager
            will review this request and respond.
          </p>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.moveOutDate || "",
              touched: touched.moveOutDate || false,
            }}
          >
            <FormLabel
              htmlFor="vacate-move-out-date"
              label="Requested Move-Out Date"
              required
            />
            <DatePicker
              id="vacate-move-out-date"
              name="requestedMoveOutDate"
              value={moveOutDate}
              onChange={(val) => {
                setMoveOutDate(val);
                setTouched({ ...touched, moveOutDate: true });
              }}
              minDate={minDateStr}
              disablePastDates
              placeholder="Select date..."
              hasError={!!errors.moveOutDate && touched.moveOutDate}
            />
            <small className="field-hint">
              Must be at least 1 month from today
            </small>
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.reason || "",
              touched: touched.reason || false,
            }}
          >
            <FormLabel
              htmlFor="vacate-reason"
              label="Reason for Vacating"
              required
            />
            <TextArea
              id="vacate-reason"
              name="reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setTouched({ ...touched, reason: true });
              }}
              placeholder="Please explain why you are requesting to vacate..."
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
          label={isSubmitting ? "Submitting..." : "Submit Request"}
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
