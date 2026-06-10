"use client";

import React from "react";
import { useAuth } from "@store/auth.store";
import { EmptyState } from "@components/EmptyState";

interface ServiceRequestsLayoutProps {
  children: React.ReactNode;
}

export default function ServiceRequestsLayout({
  children,
}: ServiceRequestsLayoutProps) {
  const { user } = useAuth();

  const maintenanceEnabled =
    user?.client?.tenantFeatures?.maintenanceRequests ?? true;

  if (!maintenanceEnabled) {
    return (
      <EmptyState
        type="error"
        icon={{ name: "bx-wrench", variant: "boxicon" }}
        title="Feature Unavailable"
        description="Maintenance request submission has been disabled by your property manager. Please contact them directly for any maintenance issues."
      />
    );
  }

  return <>{children}</>;
}
