import React from "react";
import { useTranslations } from "next-intl";
import { PendingMediaStatus } from "@store/pendingMedia.store";

import { Badge } from "./Badge";

interface UploadStatusBadgeProps {
  /** "unsaved" = picked in a form but not submitted yet. */
  status: PendingMediaStatus | "unsaved";
  className?: string;
}

const STATUS_VARIANT = {
  uploading: "warning",
  failed: "danger",
  unsaved: "pending",
} as const;

const STATUS_LABEL_KEY = {
  uploading: "uploading",
  failed: "failed",
  unsaved: "notSaved",
} as const;

export const UploadStatusBadge: React.FC<UploadStatusBadgeProps> = ({
  status,
  className = "",
}) => {
  const t = useTranslations("common.upload");
  return (
    <Badge
      variant={STATUS_VARIANT[status]}
      text={t(STATUS_LABEL_KEY[status])}
      className={`upload-status-badge ${className}`.trim()}
    />
  );
};
