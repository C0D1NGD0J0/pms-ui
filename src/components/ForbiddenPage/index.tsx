"use client";

import React from "react";
import Link from "next/link";
import { EmptyState } from "@components/EmptyState";
import { useCurrentUser } from "@hooks/useCurrentUser";

export const ForbiddenPage: React.FC = () => {
  const { user } = useCurrentUser();
  const cuid = user?.client?.cuid;
  const dashboardHref = cuid ? `/dashboard` : "/";

  return (
    <div className="page">
      <div className="page-content">
        <EmptyState
          type="error"
          icon={{ name: "bx-lock-alt", variant: "boxicon" }}
          title="Access Restricted"
          description="You don't have permission to view this page."
          action={
            <Link href={dashboardHref} className="btn btn-outline">
              Go to Dashboard
            </Link>
          }
        />
      </div>
    </div>
  );
};
