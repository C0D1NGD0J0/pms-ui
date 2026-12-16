"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { GuestRequestsView } from "./view";
import { useGuestRequestsLogic } from "./hooks";

interface GuestRequestsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function GuestRequestsPage({ params }: GuestRequestsPageProps) {
  const logic = useGuestRequestsLogic({ params });

  return <GuestRequestsView {...logic} />;
}

export default withTenantAccess(GuestRequestsPage, {
  feature: "guestPassService",
});
