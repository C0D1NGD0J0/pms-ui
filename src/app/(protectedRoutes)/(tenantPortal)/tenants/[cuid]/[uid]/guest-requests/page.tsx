"use client";

import { useEntitlements } from "@hooks/contexts";
import { withTenantAccess } from "@hooks/permissionHOCs";
import { UpgradeRequired } from "@components/UpgradeRequired/UpgradeRequired";

import { GuestRequestsView } from "./view";
import { useGuestRequestsLogic } from "./hooks";

interface GuestRequestsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function GuestRequestsPage({ params }: GuestRequestsPageProps) {
  const { hasFeature } = useEntitlements();
  const logic = useGuestRequestsLogic({ params });

  if (!hasFeature("guestPassService")) {
    return (
      <UpgradeRequired
        feature="Guest Passes"
        title="Guest Passes Not Available"
        message="Guest pass management is not available on your current plan. Upgrade to create visitor access codes."
      />
    );
  }

  return <GuestRequestsView {...logic} />;
}

export default withTenantAccess(GuestRequestsPage);
