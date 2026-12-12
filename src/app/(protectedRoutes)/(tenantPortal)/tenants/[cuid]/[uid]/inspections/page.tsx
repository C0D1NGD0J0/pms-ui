"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantInspectionListView } from "./view";
import { useTenantInspectionListLogic } from "./hooks";

interface TenantInspectionsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function TenantInspectionsPage({ params }: TenantInspectionsPageProps) {
  const logic = useTenantInspectionListLogic({ params });

  return <TenantInspectionListView {...logic} />;
}

export default withTenantAccess(TenantInspectionsPage, {
  feature: "inspectionService",
});
