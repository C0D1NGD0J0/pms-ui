"use client";

import { use } from "react";

import { VendorTeamMembersView } from "./view";
import { useVendorTeamMembersLogic } from "./hooks";

interface VendorTeamMembersPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function VendorTeamMembersPage({
  params,
}: VendorTeamMembersPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorTeamMembersLogic(cuid, uid);

  return <VendorTeamMembersView {...logic} />;
}
