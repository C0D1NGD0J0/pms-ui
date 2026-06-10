"use client";

import React from "react";
import { withTenantAccess } from "@hooks/permissionHOCs";

interface GuestRequestsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function GuestRequestsPage({ params }: GuestRequestsPageProps) {
  const { cuid } = React.use(params);
  void cuid;
  return <h1>Guests Request page placeholder</h1>;
}

export default withTenantAccess(GuestRequestsPage);
