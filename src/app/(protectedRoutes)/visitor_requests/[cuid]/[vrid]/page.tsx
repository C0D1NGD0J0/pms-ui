"use client";

import React from "react";
import { EmptyState } from "@components/EmptyState";
import { withClientAccess } from "@hooks/permissionHOCs";

function VisitorRequestDetailPage() {
  return (
    <EmptyState
      type="info"
      title="Visitor Request Details"
      description="Visitor request detail view is coming soon."
    />
  );
}

export default withClientAccess(VisitorRequestDetailPage, {
  navKey: "visitor_requests",
});
