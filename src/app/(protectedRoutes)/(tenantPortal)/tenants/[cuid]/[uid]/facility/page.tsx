"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantFacilityView } from "./view";
import { useTenantFacilityLogic } from "./hooks";

interface TenantFacilityPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function TenantFacilityPage({ params }: TenantFacilityPageProps) {
  const logic = useTenantFacilityLogic({ params });

  return <TenantFacilityView {...logic} />;
}

export default withTenantAccess(TenantFacilityPage, {
  feature: "facilityWallet",
  allowOwner: true,
});
