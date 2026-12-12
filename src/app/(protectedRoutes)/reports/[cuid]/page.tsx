"use client";

import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { ReportsView } from "./view";
import { useReportsLogic } from "./hooks";

interface ReportsPageProps {
  params: Promise<{ cuid: string }>;
}

function ReportsPage({ params }: ReportsPageProps) {
  const logic = useReportsLogic({ params });

  return <ReportsView {...logic} />;
}

export default withClientAccess(ReportsPage, {
  navKey: "reports",
  feature: "reportingAnalytics",
});
