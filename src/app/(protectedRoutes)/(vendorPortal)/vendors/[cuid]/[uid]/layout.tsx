"use client";

import React from "react";
import { use } from "react";
import { VendorPortalGuard } from "@hooks/permissionHOCs";

interface VendorPortalLayoutProps {
  children: React.ReactNode;
  params: Promise<{ cuid: string; uid: string }>;
}

export default function VendorPortalLayout({
  children,
  params,
}: VendorPortalLayoutProps) {
  const { cuid, uid } = use(params);
  return (
    <VendorPortalGuard cuid={cuid} uid={uid}>
      {children}
    </VendorPortalGuard>
  );
}
