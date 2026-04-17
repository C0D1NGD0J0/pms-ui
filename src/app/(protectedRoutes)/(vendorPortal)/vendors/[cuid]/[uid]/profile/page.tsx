"use client";

import { use } from "react";

import { VendorProfileView } from "./view";
import { useVendorProfileLogic } from "./hooks";

interface VendorProfilePageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function VendorProfilePage({ params }: VendorProfilePageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorProfileLogic(cuid, uid);

  return <VendorProfileView {...logic} />;
}
