"use client";

import { use } from "react";

import { VendorJobsView } from "./view";
import { useVendorJobsLogic } from "./hooks";

interface VendorJobsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function VendorJobsPage({ params }: VendorJobsPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorJobsLogic(cuid, uid);

  return <VendorJobsView {...logic} />;
}
