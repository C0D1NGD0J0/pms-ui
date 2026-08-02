import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { ListItem } from "@components/ListItem";
import { formatDate } from "@utils/dateFormatter";
import { DatePicker } from "@components/FormElements/DatePicker";
import type { VacateRequest } from "@interfaces/offboarding.interface";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";

interface VacateReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApprove: (data: { adjustedMoveOutDate?: string }) => void | Promise<void>;
  onReject: (data: { rejectionReason: string }) => void | Promise<void>;
  vacateRequest: VacateRequest;
  leaseNumber: string;
  propertyAddress: string;
  tenantName: string;
  isLoading?: boolean;
}

export const VacateReviewModal: React.FC<VacateReviewModalProps> = ({
  isOpen,
  onClose,
  onApprove,
  onReject,
  vacateRequest,
  leaseNumber,
  propertyAddress,
  tenantName,
  isLoading = false,
}) => {
  const [adjustedDate, setAdjustedDate] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const handleApprove = async () => {
    if (rejectionReason.trim()) {
      setRejectionReason("");
    }
    await onApprove({
      adjustedMoveOutDate: adjustedDate || undefined,
    });
    handleClose();
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      setErrors({ rejectionReason: "Rejection reason is required" });
      setTouched({ rejectionReason: true });
      return;
    }
    await onReject({ rejectionReason });
    handleClose();
  };

  const handleClose = () => {
    setAdjustedDate("");
    setRejectionReason("");
    setErrors({});
    setTouched({});
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium">
      <Modal.Header title="Review Vacate Request" onClose={handleClose} />
      <Modal.Content>
        <div className="info-list">
          <ListItem
            variant="info"
            icon="bx-user"
            title="Tenant"
            subtitle={tenantName}
          />
          <ListItem
            variant="info"
            icon="bx-file"
            title="Lease"
            subtitle={`${leaseNumber} — ${propertyAddress}`}
          />
          <ListItem
            variant="info"
            icon="bx-calendar"
            title="Requested Move-Out"
            subtitle={formatDate(vacateRequest.requestedMoveOutDate, {
              displayFormat: "shortMonth",
            })}
          />
          <ListItem
            variant="info"
            icon="bx-message-detail"
            title="Reason"
            subtitle={vacateRequest.reason}
          />
          <ListItem
            variant="info"
            icon="bx-time-five"
            title="Submitted"
            subtitle={formatDate(vacateRequest.submittedAt, {
              displayFormat: "shortMonth",
            })}
          />
        </div>

        <hr className="divider" />

        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel
              htmlFor="adjusted-move-out-date"
              label="Adjusted Move-Out Date (Optional)"
            />
            <DatePicker
              id="adjusted-move-out-date"
              name="adjustedMoveOutDate"
              value={adjustedDate}
              onChange={(val) => setAdjustedDate(val)}
              disablePastDates
              placeholder="Keep tenant's requested date"
              disabled={isLoading}
            />
            <small className="field-hint">
              Leave blank to use the tenant&apos;s requested date
            </small>
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.rejectionReason || "",
              touched: touched.rejectionReason || false,
            }}
          >
            <FormLabel
              htmlFor="rejection-reason"
              label="Rejection Reason (Required if Rejecting)"
            />
            <TextArea
              id="rejection-reason"
              name="rejectionReason"
              value={rejectionReason}
              onChange={(e) => {
                setRejectionReason(e.target.value);
                setTouched({ ...touched, rejectionReason: true });
              }}
              placeholder="Enter the reason for rejecting this request..."
              rows={3}
              disabled={isLoading}
            />
          </FormField>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          type="button"
          label="Reject"
          className="btn-danger"
          onClick={handleReject}
          icon={<Icon name="bx-x" />}
          disabled={isLoading}
        />
        <Button
          type="button"
          className="btn-primary"
          label={isLoading ? "Processing..." : "Approve & Terminate"}
          icon={
            <Icon name={isLoading ? "bx-loader-alt bx-spin" : "bx-check"} />
          }
          onClick={handleApprove}
          disabled={isLoading}
        />
      </Modal.Footer>
    </Modal>
  );
};
