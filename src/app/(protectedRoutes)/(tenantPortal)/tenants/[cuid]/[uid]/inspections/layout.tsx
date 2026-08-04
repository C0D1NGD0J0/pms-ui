"use client";

import React from "react";
import { useAuth } from "@store/auth.store";
import { EmptyState } from "@components/EmptyState";

interface InspectionsLayoutProps {
  children: React.ReactNode;
}

export default function InspectionsLayout({
  children,
}: InspectionsLayoutProps) {
  const { user } = useAuth();

  const inspectionsEnabled = user?.client?.tenantFeatures?.inspections ?? true;

  if (!inspectionsEnabled) {
    return (
      <EmptyState
        type="error"
        icon={{ name: "bx-search-alt", variant: "boxicon" }}
        title="Feature Unavailable"
        description="Inspection reports have been disabled by your property manager."
      />
    );
  }

  return <>{children}</>;
}
