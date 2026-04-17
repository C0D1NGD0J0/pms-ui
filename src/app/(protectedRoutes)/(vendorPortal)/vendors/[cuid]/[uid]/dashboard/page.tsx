"use client";

import { use } from "react";

import { VendorDashboardView } from "./view";
import { useVendorDashboardLogic } from "./hooks";

interface VendorDashboardPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function VendorDashboardPage({
  params,
}: VendorDashboardPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorDashboardLogic(cuid, uid);

  return <VendorDashboardView {...logic} />;
}
