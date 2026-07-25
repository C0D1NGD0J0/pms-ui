"use client";

import React, { use } from "react";
import { Loading } from "@components/Loading";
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

  if (!logic.activeRoom) {
    return <Loading description="Loading rooms..." />;
  }

  return <InspectionDetailView {...logic} />;
}

export default withClientAccess(InspectionDetailPage, {
  navKey: "inspections",
});
