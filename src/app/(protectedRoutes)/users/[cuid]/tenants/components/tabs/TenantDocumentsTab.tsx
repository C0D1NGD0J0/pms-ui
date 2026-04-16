"use client";

import React from "react";
import { DocumentsTab } from "@components/UserDetail";

interface TenantDocumentsTabProps {
  tenant: any;
}

export const TenantDocumentsTab: React.FC<TenantDocumentsTabProps> = ({
  tenant,
}) => {
  const documents =
    tenant.tenantInfo?.leaseHistory &&
    tenant.tenantInfo.leaseHistory.length > 0
      ? tenant.tenantInfo.leaseHistory.map((lease: any, index: number) => ({
          id: `lease-${index}`,
          title: `Lease Agreement - ${lease.propertyName}`,
          type: "lease",
          subtitle: `Unit ${lease.unitNumber} • ${
            lease.status.charAt(0).toUpperCase() + lease.status.slice(1)
          } • ${new Date(lease.leaseStart).toLocaleDateString()} - ${new Date(
            lease.leaseEnd
          ).toLocaleDateString()}`,
          icon: "lease",
          status:
            lease.status === "active"
              ? ("valid" as const)
              : ("expired" as const),
          expiryDate: lease.leaseEnd,
        }))
      : undefined;

  return <DocumentsTab userType="tenant" documents={documents} />;
};
