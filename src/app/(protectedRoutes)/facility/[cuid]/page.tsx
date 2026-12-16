"use client";

import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { FacilityView } from "./view";
import { useFacilityPageLogic } from "./hooks";

interface FacilityPageProps {
  params: Promise<{ cuid: string }>;
}

function FacilityPage({ params }: FacilityPageProps) {
  const logic = useFacilityPageLogic({ params });

  return <FacilityView {...logic} />;
}

export default withClientAccess(FacilityPage, {
  navKey: "facility",
  feature: "facilityWallet",
});
