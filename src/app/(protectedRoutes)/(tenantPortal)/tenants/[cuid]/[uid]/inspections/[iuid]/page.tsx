"use client";

import { use } from "react";
import { Loading } from "@components/Loading";
import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantInspectionDetailView } from "./view";
import { useTenantInspectionDetailLogic } from "./hooks";

interface TenantInspectionDetailPageProps {
  params: Promise<{ cuid: string; uid: string; iuid: string }>;
}

function TenantInspectionDetailPage({
  params,
}: TenantInspectionDetailPageProps) {
  const { cuid, uid, iuid } = use(params);
  const logic = useTenantInspectionDetailLogic({ cuid, uid, iuid });

  if (logic.isLoading || !logic.inspection) {
    return <Loading description="Loading inspection..." />;
  }

  return (
    <TenantInspectionDetailView {...logic} inspection={logic.inspection} />
  );
}

export default withTenantAccess(TenantInspectionDetailPage);
