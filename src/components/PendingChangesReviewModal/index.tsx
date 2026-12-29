"use client";
import React, { useState } from "react";
import { humanize } from "@utils/helpers";
import { useTranslations } from "next-intl";
import { ListItem } from "@components/ListItem";
import { Modal } from "@components/FormElements/Modal";
import { formatDistanceToNow, isValid } from "date-fns";
import { ImageGallery } from "@components/ImageGallery";
import { useNotification } from "@hooks/useNotification";
import { FormLabel, Button } from "@components/FormElements";
import { TextArea } from "@components/FormElements/TextArea";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  IPendingChangesPreview,
  IPendingMediaPreview,
} from "@interfaces/property.interface";

export type EntityType = "property" | "lease" | "unit";

type Translate = ReturnType<typeof useTranslations>;

interface PendingChangesReviewModalProps {
  visible: boolean;
  entityType: EntityType;
  entity: any;
  pendingChanges: IPendingChangesPreview | null;
  /** Only needed when the preview carries no displayName (properties) */
  requesterName?: string;
  onSuccess: () => void;
  onCancel: () => void;
  onApprove: (notes?: string) => Promise<void>;
  onReject: (reason: string) => Promise<void>;
  isLoading?: boolean;
}

// Keys are dot-notation paths ("fees.rentAmount") or bare field names
const formatFieldLabel = (
  t: Translate,
  key: string,
  entityType: EntityType
): string => {
  if (key === "name") return t(`nameLabel.${entityType}`);
  if (t.has(`fields.${key}`)) return t(`fields.${key}`);
  return humanize(key.split(".").pop() ?? key);
};

const formatValue = (t: Translate, value: unknown): string => {
  if (value === null || value === undefined) return t("notSet");
  if (typeof value === "boolean") return value ? t("yes") : t("no");
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
};

const getNestedValue = (obj: any, path: string): any =>
  path.split(".").reduce((curr, key) => curr?.[key], obj);

const formatRequestedAt = (updatedAt: unknown): string | null => {
  if (!updatedAt) return null;
  const requestedAt = new Date(updatedAt as string | number | Date);
  if (!isValid(requestedAt)) return null;
  return formatDistanceToNow(requestedAt, { addSuffix: true });
};

const getEntityName = (
  t: Translate,
  entityType: EntityType,
  entity: any
): string => {
  switch (entityType) {
    case "property":
      return entity.name || t("entityName.property");
    case "lease":
      return entity.leaseNumber
        ? t("entityName.leaseNumber", { number: entity.leaseNumber })
        : t("entityName.lease");
    case "unit":
      return entity.unitNumber || t("entityName.unit");
  }
};

const FieldChange: React.FC<{
  t: Translate;
  label: string;
  currentValue: unknown;
  proposedValue: unknown;
}> = ({ t, label, currentValue, proposedValue }) => (
  <div className="field-change">
    <div className="field-label">
      <strong>{label}</strong>
    </div>
    <div className="field-comparison">
      <div className="current-value">
        <div className="value-label">{t("current")}</div>
        <div className="value-content current">
          {formatValue(t, currentValue)}
        </div>
      </div>
      <div className="arrow">→</div>
      <div className="proposed-value">
        <div className="value-label">{t("proposed")}</div>
        <div className="value-content proposed">
          {formatValue(t, proposedValue)}
        </div>
      </div>
    </div>
  </div>
);

const PendingMedia: React.FC<{
  t: Translate;
  pendingMedia: IPendingMediaPreview;
}> = ({ t, pendingMedia }) => (
  <div className="field-change pending-media">
    <div className="field-label">
      <strong>{t("newFilesTitle")}</strong>
    </div>
    {pendingMedia.images.length > 0 && (
      <ImageGallery
        layout="grid"
        mediaItems={pendingMedia.images.map((image) => ({
          url: image.url,
          key: image.key,
          filename: image.filename,
          type: "image" as const,
        }))}
      />
    )}
    {pendingMedia.documents.map((document, index) => (
      <ListItem
        key={document._id || document.key || index}
        icon="bx-file"
        variant="document"
        title={document.documentName || t("document")}
        subtitle={humanize(document.documentType || "other")}
        actionIcon="bx-show"
        onAction={() => window.open(document.url, "_blank", "noopener")}
      />
    ))}
  </div>
);

// ── Main component ──────────────────────────────────────────────────
export const PendingChangesReviewModal: React.FC<
  PendingChangesReviewModalProps
> = ({
  visible,
  entityType,
  entity,
  pendingChanges,
  requesterName,
  onSuccess,
  onCancel,
  onApprove,
  onReject,
  isLoading = false,
}) => {
  const t = useTranslations("pendingChanges");
  const [notes, setNotes] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);

  const permission = useUnifiedPermissions();
  const { openNotification } = useNotification();

  const handleApprove = async () => {
    try {
      await onApprove(notes.trim() || undefined);
      setNotes("");
      setShowRejectForm(false);
      onSuccess();
    } catch (error: any) {
      openNotification(
        "error",
        t("approvalFailed"),
        error?.response?.data?.message ||
          error?.message ||
          t("approvalFailedMessage")
      );
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return;

    try {
      await onReject(rejectReason.trim());
      setRejectReason("");
      setShowRejectForm(false);
      onSuccess();
    } catch (error: any) {
      openNotification(
        "error",
        t("rejectionFailed"),
        error?.response?.data?.message ||
          error?.message ||
          t("rejectionFailedMessage")
      );
    }
  };

  const handleCancel = () => {
    if (isLoading) return;
    setNotes("");
    setRejectReason("");
    setShowRejectForm(false);
    onCancel();
  };

  if (!entity || !pendingChanges) return null;

  const changes = Object.entries(pendingChanges.changes ?? {});
  const { pendingMedia } = pendingChanges;
  const newFilesCount = pendingMedia
    ? pendingMedia.images.length + pendingMedia.documents.length
    : 0;
  const requester =
    pendingChanges.displayName || requesterName || t("unknownUser");
  const requestedAt = formatRequestedAt(pendingChanges.updatedAt);

  return (
    <Modal isOpen={visible} onClose={handleCancel} size="large">
      <Modal.Header
        title={t(`reviewTitle.${entityType}`)}
        onClose={handleCancel}
      />

      <Modal.Content>
        <div className="entity-changes-modal">
          <div className="header-info">
            <h3>{getEntityName(t, entityType, entity)}</h3>
            <p className="requester-info">
              {t("requestedBy")} <strong>{requester}</strong>
              {requestedAt && ` • ${requestedAt}`}
            </p>
          </div>

          <div className="changes-summary">
            <p>
              {t("fieldsChanged", { count: changes.length })}
              {pendingMedia && `, ${t("newFiles", { count: newFilesCount })}`}
            </p>
          </div>

          <div className="changes-list">
            {changes.map(([key, proposedValue]) => (
              <FieldChange
                key={key}
                t={t}
                label={formatFieldLabel(t, key, entityType)}
                currentValue={getNestedValue(entity, key)}
                proposedValue={proposedValue}
              />
            ))}
            {pendingMedia && <PendingMedia t={t} pendingMedia={pendingMedia} />}
          </div>

          {!showRejectForm ? (
            permission.isManagerOrAbove && (
              <div className="action-area">
                <div className="approval-notes">
                  <FormLabel
                    htmlFor="approval-notes"
                    label={t("approvalNotes")}
                  />
                  <TextArea
                    id="approval-notes"
                    name="approvalNotes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t("approvalNotesPlaceholder")}
                    rows={3}
                    maxLength={500}
                  />
                </div>
              </div>
            )
          ) : (
            <div className="reject-form">
              <FormLabel htmlFor="rejection-reason" label="">
                <strong>{t("rejectionReason")}</strong>
              </FormLabel>
              <TextArea
                id="rejection-reason"
                name="rejectionReason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t("rejectionReasonPlaceholder")}
                rows={4}
                maxLength={500}
                required
              />
            </div>
          )}
        </div>
      </Modal.Content>

      <Modal.Footer>
        {!showRejectForm ? (
          <>
            <Button
              label={t("cancel")}
              onClick={handleCancel}
              disabled={isLoading}
              className="btn-default"
            />
            {permission.isManagerOrAbove && (
              <>
                <Button
                  label={t("reject")}
                  onClick={() => setShowRejectForm(true)}
                  disabled={isLoading}
                  className="btn-danger"
                />
                <Button
                  label={t("approve")}
                  onClick={handleApprove}
                  loading={isLoading}
                  className="btn-primary"
                />
              </>
            )}
          </>
        ) : (
          <>
            <Button
              label={t("back")}
              onClick={() => setShowRejectForm(false)}
              disabled={isLoading}
              className="btn-default"
            />
            <Button
              label={t("confirmRejection")}
              onClick={handleReject}
              disabled={!rejectReason.trim()}
              loading={isLoading}
              className="btn-danger"
            />
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
};
