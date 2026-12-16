"use client";

import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { ServiceRequestDetailView } from "./view";
import { useServiceRequestDetailLogic } from "./hooks";

interface MRDetailPageProps {
  params: Promise<{ cuid: string; mruid: string }>;
}

function MRDetailPage({ params }: MRDetailPageProps) {
  const logic = useServiceRequestDetailLogic({ params });

  return <ServiceRequestDetailView {...logic} />;
}

export default withClientAccess(MRDetailPage, {
  navKey: "service_requests",
  feature: "maintenanceRequestService",
});
