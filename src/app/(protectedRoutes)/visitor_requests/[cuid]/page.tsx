"use client";

import React from "react";
import { EmptyState } from "@components/EmptyState";
import { withClientAccess } from "@hooks/permissionHOCs";

function VisitorRequestsPage() {
  return (
    <EmptyState
      type="info"
      title="Visitor Requests"
      description="Visitor request management is coming soon."
    />
  );
}

export default withClientAccess(VisitorRequestsPage, {
  navKey: "visitor_requests",
});
