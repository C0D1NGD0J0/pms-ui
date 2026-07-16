"use client";

import React from "react";
import { ForbiddenPage } from "@components/ForbiddenPage";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isRootAdmin } = useUnifiedPermissions();

  if (!isRootAdmin) {
    return <ForbiddenPage />;
  }

  return <>{children}</>;
}
