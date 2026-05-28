"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantLeaseView } from "./view";
import { useTenantLeaseLogic } from "./hooks";

interface TenantLeasePageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function TenantLeasePage({ params }: TenantLeasePageProps) {
  const logic = useTenantLeaseLogic({ params });

  return (
    <TenantLeaseView
      cuid={logic.cuid}
      uid={logic.uid}
      isLoading={logic.isLoading}
      activeLease={logic.activeLease}
      filteredLeases={logic.filteredLeases}
      stats={logic.stats}
      statusFilter={logic.statusFilter}
      hasActiveFilter={logic.hasActiveFilter}
      setStatusFilter={logic.setStatusFilter}
    />
  );
}

export default withTenantAccess(TenantLeasePage);
