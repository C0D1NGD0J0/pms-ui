import React from "react";
import { Loading } from "@components/Loading";
import { PageHeader } from "@components/PageElements/Header";
import { ProjectsTab } from "@users/vendors/components/tabs";
import type { VendorDetailResponse } from "@interfaces/user.interface";

interface VendorJobsViewProps {
  vendor: VendorDetailResponse | undefined;
  isLoading: boolean;
}

export function VendorJobsView({ vendor, isLoading }: VendorJobsViewProps) {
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
