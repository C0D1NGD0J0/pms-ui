"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { MyUnitView } from "./view";
import { useMyUnitLogic } from "./hooks";

interface MyUnitPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function MyUnitPage({ params }: MyUnitPageProps) {
  const logic = useMyUnitLogic({ params });

  return <MyUnitView {...logic} />;
}

// Linked from the owner sidebar only; tenants see their unit on the lease page
export default withTenantAccess(MyUnitPage, { allowOwner: true });
