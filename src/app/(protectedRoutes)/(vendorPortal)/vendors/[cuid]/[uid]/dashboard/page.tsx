"use client";

import { use } from "react";
import { withVendorAccess } from "@hooks/permissionHOCs";

import { VendorDashboardView } from "./view";
import { useVendorDashboardLogic } from "./hooks";

interface VendorDashboardPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function VendorDashboardPage({ params }: VendorDashboardPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorDashboardLogic(cuid, uid);

  return <VendorDashboardView {...logic} />;
}

export default withVendorAccess(VendorDashboardPage);
