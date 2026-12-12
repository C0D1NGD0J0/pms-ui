"use client";

import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { GuestPassDetailView } from "./view";
import { useGuestPassDetailLogic } from "./hooks/useGuestPassDetailLogic";

interface GuestPassDetailPageProps {
  params: Promise<{ cuid: string; vrid: string }>;
}

function GuestPassDetailPage({ params }: GuestPassDetailPageProps) {
  const logic = useGuestPassDetailLogic({ params });
  return <GuestPassDetailView {...logic} />;
}

export default withClientAccess(GuestPassDetailPage, {
  navKey: "visitor_requests",
  feature: "guestPassService",
});
