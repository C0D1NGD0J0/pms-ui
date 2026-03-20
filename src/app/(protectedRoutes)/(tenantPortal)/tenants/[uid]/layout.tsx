"use client";

import React from "react";
import { use } from "react";
import { TenantPortalGuard } from "@hooks/permissionHOCs";

interface TenantPortalLayoutProps {
  children: React.ReactNode;
  params: Promise<{ uid: string }>;
}

export default function TenantPortalLayout({
  children,
  params,
}: TenantPortalLayoutProps) {
  const { uid } = use(params);
  return <TenantPortalGuard uid={uid}>{children}</TenantPortalGuard>;
}
