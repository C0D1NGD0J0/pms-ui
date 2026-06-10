"use client";

import { use } from "react";
import { withVendorAccess } from "@hooks/permissionHOCs";

import { VendorSRDetailView } from "./view";
import { useVendorServiceRequestDetailLogic } from "../hooks";

interface VendorSRDetailPageProps {
  params: Promise<{ cuid: string; uid: string; mruid: string }>;
}

function VendorSRDetailPage({ params }: VendorSRDetailPageProps) {
  const { cuid, uid, mruid } = use(params);
  const logic = useVendorServiceRequestDetailLogic(cuid, uid, mruid);

  return <VendorSRDetailView {...logic} />;
}

export default withVendorAccess(VendorSRDetailPage);
