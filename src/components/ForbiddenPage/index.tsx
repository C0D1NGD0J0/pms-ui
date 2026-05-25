"use client";

import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useCurrentUser } from "@hooks/useCurrentUser";

export const ForbiddenPage: React.FC = () => {
  const { user } = useCurrentUser();
  const cuid = user?.client?.cuid;
  const dashboardHref = cuid ? `/dashboard` : "/";

  return (
    <div className="forbidden-page">
      <div className="forbidden-page__content">
        <div className="forbidden-page__icon">
          <Icon name="bx-lock-alt" />
        </div>
        <h2 className="forbidden-page__title">Access Restricted</h2>
        <p className="forbidden-page__description">
          Your department doesn&apos;t have access to this section.
        </p>
        <Link href={dashboardHref} className="btn btn--primary">
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
};
