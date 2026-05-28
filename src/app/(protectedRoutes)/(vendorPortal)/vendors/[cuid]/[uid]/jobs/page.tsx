"use client";

import { use } from "react";
import { withVendorAccess } from "@hooks/permissionHOCs";

import { VendorJobsView } from "./view";

interface VendorJobsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function VendorJobsPage({ params }: VendorJobsPageProps) {
  const { cuid, uid } = use(params);
  return <VendorJobsView cuid={cuid} uid={uid} />;
}

export default withVendorAccess(VendorJobsPage);
