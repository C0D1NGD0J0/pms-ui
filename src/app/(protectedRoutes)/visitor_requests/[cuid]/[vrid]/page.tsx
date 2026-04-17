"use client";

import React from "react";
import { EmptyState } from "@components/EmptyState";
import { withClientAccess } from "@hooks/permissionHOCs";

interface VisitorRequestDetailPageProps {
  params: Promise<{ cuid: string; vrid: string }>;
}

function VisitorRequestDetailPage(_props: VisitorRequestDetailPageProps) {
  return (
    <EmptyState
      type="info"
      title="Visitor Request Details"
      description="Visitor request detail view is coming soon."
    />
  );
}

export default withClientAccess(VisitorRequestDetailPage);
