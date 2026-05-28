"use client";

import { use } from "react";
import { withVendorAccess } from "@hooks/permissionHOCs";

import { VendorProfileView } from "./view";
import { useVendorProfileLogic } from "./hooks";

interface VendorProfilePageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function VendorProfilePage({ params }: VendorProfilePageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorProfileLogic(cuid, uid);

  return <VendorProfileView {...logic} />;
}

export default withVendorAccess(VendorProfilePage);
