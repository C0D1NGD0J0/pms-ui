"use client";

import { use } from "react";
import { Loading } from "@components/Loading";
import { EmptyState } from "@components/EmptyState";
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

  if (logic.isLoading) {
    return <Loading description="Loading inspection..." />;
  }

  if (logic.isError || !logic.inspection) {
    return (
      <EmptyState
        type="error"
        title="Inspection Not Found"
        description="The inspection could not be found or an error occurred. Please try again."
      />
    );
  }

  return (
    <TenantInspectionDetailView {...logic} inspection={logic.inspection} />
  );
}

export default withTenantAccess(TenantInspectionDetailPage);
