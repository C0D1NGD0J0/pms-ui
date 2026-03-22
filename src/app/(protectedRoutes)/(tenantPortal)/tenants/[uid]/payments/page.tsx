"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useGetClientTenant } from "@users/tenants/hooks";
import { PageHeader } from "@components/PageElements/Header";
import { PaymentHistoryTab } from "@users/tenants/components/tabs";

interface TenantPaymentsPageProps {
  params: Promise<{ uid: string }>;
}

export default function TenantPaymentsPage({
  params,
}: TenantPaymentsPageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { tenant, isLoading } = useGetClientTenant(cuid, uid, ["payments"]);

  if (isLoading) {
    return <Loading description="Loading payment history..." size="regular" />;
  }

  return (
    <div className="page tenant-portal-payments">
      <PageHeader
        title="My Payments"
        subtitle="Your payment history and upcoming rent"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <PaymentHistoryTab tenant={tenant} />
      </div>
    </div>
  );
}
