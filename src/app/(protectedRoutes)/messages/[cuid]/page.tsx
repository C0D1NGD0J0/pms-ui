"use client";

import { use } from "react";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { withClientAccess, PM_ROLES } from "@hooks/permissionHOCs";

interface Props {
  params: Promise<{ cuid: string }>;
}

function MessagesPage({ params }: Props) {
  use(params);
  return (
    <div className="page">
      <PageHeader title="Messages" withBreadcrumb={false} />
      <div className="page-content">
        <EmptyState
          type="info"
          title="Messages coming soon"
          description="In-app messaging will be available in a future update."
        />
      </div>
    </div>
  );
}

export default withClientAccess(MessagesPage, {
  allowedRoles: [...PM_ROLES],
  navKey: "messages",
});
