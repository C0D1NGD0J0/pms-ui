import React from "react";
import { Icon } from "@components/Icon";
import { Badge } from "@components/Badge";
import { useTranslations } from "next-intl";
import { Button } from "@components/FormElements";

import { UNIT_STATUS_BADGE, UnitStatus } from "./unitStatus";

interface Props {
  title: string;
  status: UnitStatus;
  isPendingApproval?: boolean;
  isDraft: boolean;
  canDuplicate: boolean;
  onDuplicate: () => void;
  onDelete: () => void;
  onClose: () => void;
  onDiscardDraft: () => void;
  onSave: () => void;
  saveLabel: string;
  saveDisabled: boolean;
  children: React.ReactNode;
}

export function UnitEditor({
  title,
  status,
  isPendingApproval = false,
  isDraft,
  canDuplicate,
  onDuplicate,
  onDelete,
  onClose,
  onDiscardDraft,
  onSave,
  saveLabel,
  saveDisabled,
  children,
}: Props) {
  const t = useTranslations("properties.units");
  const tc = useTranslations("common.actions");
  const badge = UNIT_STATUS_BADGE[status];

  return (
    <section className="units-editor" aria-label={title}>
      <header className="units-editor__header">
        <div className="units-editor__heading">
          <h4 className="units-editor__title">{title}</h4>
          <Badge variant={badge.variant} text={t(badge.labelKey)} />
          {isPendingApproval && (
            <Badge variant="warning" text={t("approval.pendingApproval")} />
          )}
        </div>
        <div className="units-editor__actions">
          <Button
            type="button"
            label={t("duplicate")}
            className="btn btn-outline btn-sm"
            icon={<Icon name="bx-copy" />}
            disabled={!canDuplicate}
            onClick={onDuplicate}
          />
          {!isDraft && (
            <Button
              type="button"
              label={t("delete")}
              className="btn btn-outline-danger btn-sm"
              icon={<Icon name="bx-trash" />}
              onClick={onDelete}
            />
          )}
          <Button
            type="button"
            label=""
            ariaLabel={tc("close")}
            className="btn btn-outline btn-sm"
            icon={<Icon name="bx-x" />}
            onClick={onClose}
          />
        </div>
      </header>

      <div className="units-editor__body">{children}</div>

      <footer className="units-editor__footer">
        {isDraft && (
          <Button
            type="button"
            label={t("discardDraft")}
            className="btn btn-outline"
            onClick={onDiscardDraft}
          />
        )}
        <Button
          type="button"
          label={saveLabel}
          className="btn btn-primary"
          disabled={saveDisabled}
          onClick={onSave}
        />
      </footer>
    </section>
  );
}
