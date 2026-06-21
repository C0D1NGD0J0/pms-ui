"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { EmptyState } from "@components/EmptyState";
import { useCurrentUser } from "@hooks/useCurrentUser";

export const ForbiddenPage: React.FC = () => {
  const t = useTranslations("errors.forbidden");
  const { user } = useCurrentUser();
  const cuid = user?.client?.cuid;
  const dashboardHref = cuid ? `/dashboard` : "/";

  return (
    <div className="page">
      <div className="page-content">
        <EmptyState
          type="error"
          icon={{ name: "bx-lock-alt", variant: "boxicon" }}
          title={t("title")}
          description={t("description")}
          action={
            <Link href={dashboardHref} className="btn btn-outline">
              {t("goToDashboard")}
            </Link>
          }
        />
      </div>
    </div>
  );
};
