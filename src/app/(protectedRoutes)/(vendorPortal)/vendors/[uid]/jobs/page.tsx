"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useGetVendor } from "@users/vendors/hooks";
import { PageHeader } from "@components/PageElements/Header";
import { ProjectsTab } from "@users/vendors/components/tabs";

interface VendorJobsPageProps {
  params: Promise<{ uid: string }>;
}

export default function VendorJobsPage({ params }: VendorJobsPageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { vendor, isLoading } = useGetVendor(cuid, uid);

  if (isLoading || !vendor) {
    return <Loading description="Loading your jobs..." size="regular" />;
  }

  return (
    <div className="page vendor-portal-jobs">
      <PageHeader
        title="My Jobs"
        subtitle="Your assigned work orders and service requests"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <ProjectsTab vendor={vendor} />
      </div>
    </div>
  );
}
