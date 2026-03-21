"use client";

import React from "react";
import { use } from "react";
import { VendorPortalGuard } from "@hooks/permissionHOCs";

interface VendorPortalLayoutProps {
  children: React.ReactNode;
  params: Promise<{ uid: string }>;
}

export default function VendorPortalLayout({
  children,
  params,
}: VendorPortalLayoutProps) {
  const { uid } = use(params);
  return <VendorPortalGuard uid={uid}>{children}</VendorPortalGuard>;
}
