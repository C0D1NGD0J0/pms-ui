"use client";
import React from "react";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@components/Badge/Badge";
import { IPendingChangesPreview } from "@interfaces/property.interface";

interface PendingChangesBannerProps {
  entityType: "property" | "lease" | "tenant" | "unit" | string;
  pendingChanges: IPendingChangesPreview;
  /** Only needed when the preview carries no displayName (properties) */
  requesterName?: string;
  onViewChanges: () => void;
}

export const PendingChangesBanner: React.FC<PendingChangesBannerProps> = ({
  entityType,
  pendingChanges,
  requesterName,
  onViewChanges,
}) => {
  const t = useTranslations("pendingChanges");
  const changesCount = Object.keys(pendingChanges?.changes ?? {}).length;
  const newFilesCount =
    (pendingChanges?.pendingMedia?.images.length ?? 0) +
    (pendingChanges?.pendingMedia?.documents.length ?? 0);

  if (!pendingChanges || (changesCount === 0 && newFilesCount === 0)) {
    return null;
  }

  const requester =
    pendingChanges.displayName || requesterName || t("unknownUser");
  const titleKey = t.has(`bannerTitle.${entityType}`) ? entityType : "other";

  const description = (
    <>
      {changesCount > 0 && (
        <Badge
          variant="warning"
          text={t("fieldsModified", { count: changesCount })}
        />
      )}
      {newFilesCount > 0 && (
        <Badge
          variant="warning"
          text={t("newFiles", { count: newFilesCount })}
        />
      )}
      <span>
        {t("by")} <strong>{requester}</strong>
        {pendingChanges.updatedAt &&
          ` • ${formatDistanceToNow(new Date(pendingChanges.updatedAt), {
            addSuffix: true,
          })}`}
      </span>
    </>
  );

  return (
    <Banner
      type="warning"
      title={t(`bannerTitle.${titleKey}`)}
      description={description}
      icon="bx-time-five"
      actions={[
        {
          label: t("viewChanges"),
          onClick: onViewChanges,
          variant: "secondary",
        },
      ]}
    />
  );
};
