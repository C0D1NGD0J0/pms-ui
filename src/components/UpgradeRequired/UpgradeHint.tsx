"use client";
import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Button } from "@components/FormElements";

/**
 * The small "Upgrade to unlock" link under a setting the plan doesn't include. The control
 * beside it already shows the lock, so this reads as a plain text link.
 */
export const UpgradeHint: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const t = useTranslations("common.upgrade");
  return (
    <Button
      className="btn-text upgrade-hint"
      label={t("unlockHint")}
      icon={<Icon name="bx-right-arrow-alt" />}
      iconPosition="right"
      onClick={onClick}
    />
  );
};
