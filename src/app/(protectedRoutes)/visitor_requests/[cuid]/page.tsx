"use client";

import React from "react";
import { useEntitlements } from "@hooks/contexts";
import { withClientAccess } from "@hooks/permissionHOCs";
import { UpgradeRequired } from "@components/UpgradeRequired/UpgradeRequired";

import { VisitorRequestsView } from "./view";
import { useVisitorRequestsLogic } from "./hooks";

interface VisitorRequestsPageProps {
  params: Promise<{ cuid: string }>;
}

function VisitorRequestsPage({ params }: VisitorRequestsPageProps) {
  const { hasFeature } = useEntitlements();
  const logic = useVisitorRequestsLogic({ params });

  if (!hasFeature("guestPassService")) {
    return (
      <UpgradeRequired
        feature="Guest Passes"
        title="Guest Passes Not Available"
        message="Guest pass management is not available on your current plan. Upgrade to create and manage visitor access codes."
      />
    );
  }

  return <VisitorRequestsView {...logic} />;
}

export default withClientAccess(VisitorRequestsPage, {
  navKey: "visitor_requests",
});
