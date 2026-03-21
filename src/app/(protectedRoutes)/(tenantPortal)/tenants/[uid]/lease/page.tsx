"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useGetClientTenant } from "@users/tenants/hooks";
import { PageHeader } from "@components/PageElements/Header";
import { LeaseDetailsTab } from "@users/tenants/components/tabs";

interface TenantLeasePageProps {
  params: Promise<{ uid: string }>;
}

export default function TenantLeasePage({ params }: TenantLeasePageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { tenant, isLoading } = useGetClientTenant(cuid, uid, ["lease"]);

  if (isLoading) {
    return <Loading description="Loading lease details..." size="regular" />;
  }

  return (
    <div className="page tenant-portal-lease">
      <PageHeader
        title="My Lease"
        subtitle="Your active lease details and payment information"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <LeaseDetailsTab tenant={tenant} />
      </div>
    </div>
  );
}
