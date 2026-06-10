"use client";

import { use } from "react";
import { withClientAccess, PM_ROLES } from "@hooks/permissionHOCs";

import { useDashboardLogic } from "./hook";
import { DashboardView as Component } from "./view";

interface DashboardPageProps {
  params: Promise<{ cuid: string }>;
}

function Dashboard({ params }: DashboardPageProps) {
  const { cuid } = use(params);
  const logic = useDashboardLogic(cuid);

  return <Component {...logic} />;
}

export default withClientAccess(Dashboard, {
  allowedRoles: [...PM_ROLES],
  navKey: "dashboard",
});
