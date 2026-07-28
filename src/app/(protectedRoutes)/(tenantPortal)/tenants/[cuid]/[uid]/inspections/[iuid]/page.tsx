"use client";

import { use } from "react";
import { Banner } from "@components/Banner";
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

  if (logic.isLoading) {
    return <Loading description="Loading inspection..." />;
  }

  if (logic.isError || !logic.inspection) {
    return (
      <Banner
        type="error"
        title="Failed to load inspection"
        description="The inspection could not be found or an error occurred. Please try again."
      />
    );
  }

  return (
    <TenantInspectionDetailView {...logic} inspection={logic.inspection} />
  );
}

export default withTenantAccess(TenantInspectionDetailPage);
