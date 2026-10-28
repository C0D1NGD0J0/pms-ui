import React from "react";
import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { ListItem } from "@components/ListItem";
import { formatDate } from "@utils/dateFormatter";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { getProposedRenewalTerm } from "@utils/leaseHelpers";
import type { RenewalRequest } from "@interfaces/offboarding.interface";
import {
  FormField,
  FormLabel,
  TextArea,
  Button,
  Modal,
} from "@components/FormElements";
import {
  RENEWAL_REJECTION_REASON_MAX_LENGTH,
  RENEWAL_REJECTION_REASON_MIN_LENGTH,
  RenewalRejectionFormValues,
  renewalRejectionSchema,
} from "@validations/lease.validations";

interface RenewalRequestReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApprove: () => Promise<void>;
  onReject: (data: { rejectionReason: string }) => Promise<void>;
  renewalRequest: RenewalRequest;
  currentEndDate?: string | Date;
  leaseNumber: string;
  propertyAddress: string;
  tenantName: string;
  isLoading?: boolean;
}

export const RenewalRequestReviewModal: React.FC<
  RenewalRequestReviewModalProps
> = ({
  isOpen,
  onClose,
  onApprove,
  onReject,
  renewalRequest,
  currentEndDate,
  leaseNumber,
  propertyAddress,
  tenantName,
  isLoading = false,
}) => {
  const t = useTranslations("leases.modals.renewalReview");

  const form = useForm<RenewalRejectionFormValues>({
    initialValues: { rejectionReason: "" },
    validate: zod4Resolver(renewalRejectionSchema),
  });

  const proposedTerm = currentEndDate
    ? getProposedRenewalTerm(currentEndDate, renewalRequest.requestedTermMonths)
    : null;

  const rejectionError = form.errors.rejectionReason
    ? t(`errors.${form.errors.rejectionReason}`, {
        min: RENEWAL_REJECTION_REASON_MIN_LENGTH,
        max: RENEWAL_REJECTION_REASON_MAX_LENGTH,
      })
    : "";

  const handleClose = () => {
    form.reset();
    onClose();
  };

  // The mutation shows the error toast; the modal only closes once the decision is saved
  const closeOnSuccess = async (decide: () => Promise<void>) => {
    try {
      await decide();
      handleClose();
    } catch {
      // keep the modal open so the user can retry
    }
  };

  const handleApprove = () => {
    form.clearErrors();
    return closeOnSuccess(onApprove);
  };

  const handleReject = () => {
    if (form.validate().hasErrors) return;
    return closeOnSuccess(() =>
      onReject({ rejectionReason: form.getValues().rejectionReason.trim() })
    );
  };

  const shortDate = (date: string) =>
    formatDate(date, { displayFormat: "shortMonth" });

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium">
      <Modal.Header title={t("title")} onClose={handleClose} />
      <Modal.Content>
        <div className="info-list">
          <ListItem
            variant="info"
            icon="bx-user"
            title={t("tenant")}
            subtitle={tenantName}
          />
          <ListItem
            variant="info"
            icon="bx-file"
            title={t("lease")}
            subtitle={`${leaseNumber} — ${propertyAddress}`}
          />
          <ListItem
            variant="info"
            icon="bx-calendar"
            title={t("requestedTerm")}
            subtitle={t("termMonths", {
              count: renewalRequest.requestedTermMonths,
            })}
          />
          {proposedTerm && (
            <ListItem
              variant="info"
              icon="bx-calendar-check"
              title={t("proposedTerm")}
              subtitle={t("proposedTermValue", {
                start: shortDate(proposedTerm.startDate),
                end: shortDate(proposedTerm.endDate),
              })}
            />
          )}
          <ListItem
            variant="info"
            icon="bx-message-detail"
            title={t("message")}
            subtitle={renewalRequest.message || t("noMessage")}
          />
          <ListItem
            variant="info"
            icon="bx-time-five"
            title={t("submitted")}
            subtitle={shortDate(renewalRequest.submittedAt)}
          />
          {renewalRequest.holdUntil && (
            <ListItem
              variant="info"
              icon="bx-lock-alt"
              title={t("holdUntil")}
              subtitle={shortDate(renewalRequest.holdUntil)}
            />
          )}
        </div>

        <hr className="divider" />

        <div className="form-fields">
          <FormField error={{ msg: rejectionError, touched: true }}>
            <FormLabel
              htmlFor="rejection-reason"
              label={t("rejectionReason")}
            />
            <TextArea
              id="rejection-reason"
              name="rejectionReason"
              rows={3}
              value={form.values.rejectionReason}
              onChange={(e) =>
                form.setFieldValue("rejectionReason", e.target.value)
              }
              placeholder={t("rejectionReasonPlaceholder")}
              maxLength={RENEWAL_REJECTION_REASON_MAX_LENGTH}
              disabled={isLoading}
            />
          </FormField>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          type="button"
          label={t("reject")}
          className="btn-danger"
          onClick={handleReject}
          icon={<Icon name="bx-x" />}
          disabled={isLoading}
        />
        <Button
          type="button"
          className="btn-primary"
          label={isLoading ? t("processing") : t("approve")}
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
