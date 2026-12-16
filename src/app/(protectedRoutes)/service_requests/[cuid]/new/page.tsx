"use client";

import React from "react";
import {
  withActiveSubscription,
  withClientAccess,
} from "@hooks/permissionHOCs";

import { NewServiceRequestView } from "./view";
import { useServiceRequestNewLogic } from "../hooks";

interface NewServiceRequestPageProps {
  params: Promise<{ cuid: string }>;
}

function NewServiceRequestPage({ params }: NewServiceRequestPageProps) {
  const logic = useServiceRequestNewLogic({ params });

  return <NewServiceRequestView {...logic} />;
}

export default withClientAccess(withActiveSubscription(NewServiceRequestPage), {
  navKey: "service_requests",
  feature: "maintenanceRequestService",
});
