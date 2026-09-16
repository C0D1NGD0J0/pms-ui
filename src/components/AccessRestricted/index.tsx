"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

interface AccessRestrictedProps {
  /** "feature" = plan upgrade needed, "permission" = RBAC denied */
  reason: "feature" | "permission";
}

export const AccessRestricted: React.FC<AccessRestrictedProps> = ({
  reason,
}) => {
  const t = useTranslations("common.accessRestricted");
  const router = useRouter();
  const { client } = useAuth();
  const { isAdmin, isSuperAdmin } = useUnifiedPermissions();

  const canManagePlan = isAdmin || isSuperAdmin;

  if (reason === "feature") {
    return (
      <EmptyState
        icon={{ name: "bx-lock-alt", variant: "boxicon" }}
        title={t("upgradeTitle")}
        description={canManagePlan ? t("upgradeDesc") : t("upgradeDescStaff")}
        action={
          canManagePlan && client?.cuid ? (
            <Button
              label={t("viewPlans")}
              className="btn btn-primary"
              icon={<Icon name="bx-crown" />}
              onClick={() =>
                router.push(
                  `/client/${client.cuid}/account_settings?activeTab=subscription`
                )
              }
            />
          ) : undefined
        }
      />
    );
  }

  return (
    <EmptyState
      icon={{ name: "bx-lock-alt", variant: "boxicon" }}
      title={t("permissionTitle")}
      description={t("permissionDesc")}
    />
  );
};
