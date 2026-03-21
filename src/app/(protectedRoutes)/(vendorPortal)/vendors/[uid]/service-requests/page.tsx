"use client";

import React, { use } from "react";
import { PageHeader } from "@components/PageElements/Header";

interface VendorServiceRequestsPageProps {
  params: Promise<{ uid: string }>;
}

export default function VendorServiceRequestsPage({
  params,
}: VendorServiceRequestsPageProps) {
  use(params);

  return (
    <div className="page vendor-portal-service-requests">
      <PageHeader
        title="Service Requests"
        subtitle="View and manage your assigned service requests"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <div className="panel">
          <div className="panel-content">
            <div className="detail-empty-state">
              <i className="bx bx-wrench"></i>
              <h3>Service Requests Coming Soon</h3>
              <p>
                You will be able to view and manage assigned service requests
                here.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
