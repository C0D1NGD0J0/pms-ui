"use client";

import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { VisitorRequestsView } from "./view";
import { useVisitorRequestsLogic } from "./hooks";

interface VisitorRequestsPageProps {
  params: Promise<{ cuid: string }>;
}

function VisitorRequestsPage({ params }: VisitorRequestsPageProps) {
  const logic = useVisitorRequestsLogic({ params });

  return <VisitorRequestsView {...logic} />;
}

export default withClientAccess(VisitorRequestsPage, {
  navKey: "visitor_requests",
  feature: "guestPassService",
});
