"use client";

import React, { use } from "react";
import { Loading } from "@components/Loading";
import { EmptyState } from "@components/EmptyState";
import { withClientAccess } from "@hooks/permissionHOCs";

import { InspectionDetailView } from "./view";
import { useInspectionDetailLogic } from "./hooks";

interface InspectionDetailPageProps {
  params: Promise<{ cuid: string; iuid: string }>;
}

function InspectionDetailPage({ params }: InspectionDetailPageProps) {
  const { iuid } = use(params);
  const logic = useInspectionDetailLogic({ iuid });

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
    <InspectionDetailView
      {...logic}
      inspection={logic.inspection}
      activeRoom={logic.activeRoom}
    />
  );
}

export default withClientAccess(InspectionDetailPage, {
  navKey: "inspections",
  feature: "inspectionService",
});
