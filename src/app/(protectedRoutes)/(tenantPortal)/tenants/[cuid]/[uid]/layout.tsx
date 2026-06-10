"use client";

import React from "react";
import { use } from "react";
import { TenantPortalGuard } from "@hooks/permissionHOCs";

interface TenantPortalLayoutProps {
  children: React.ReactNode;
  params: Promise<{ cuid: string; uid: string }>;
}

export default function TenantPortalLayout({
  children,
  params,
}: TenantPortalLayoutProps) {
  const { cuid, uid } = use(params);
  return (
    <TenantPortalGuard cuid={cuid} uid={uid}>
      {children}
    </TenantPortalGuard>
  );
}
