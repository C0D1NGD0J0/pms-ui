"use client";

import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { ServiceRequestsView } from "./view";
import { useServiceRequestsLogic } from "./hooks";

interface ServiceRequestsPageProps {
  params: Promise<{ cuid: string }>;
}

function ServiceRequestsPage({ params }: ServiceRequestsPageProps) {
  const logic = useServiceRequestsLogic({ params });

  return <ServiceRequestsView {...logic} />;
}

export default withClientAccess(ServiceRequestsPage, {
  navKey: "service_requests",
  feature: "maintenanceRequestService",
});
