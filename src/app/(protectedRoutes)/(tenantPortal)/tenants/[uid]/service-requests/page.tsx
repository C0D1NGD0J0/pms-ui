"use client";

import React, { use } from "react";
import { PageHeader } from "@components/PageElements/Header";

interface TenantServiceRequestsPageProps {
  params: Promise<{ uid: string }>;
}

export default function TenantServiceRequestsPage({
  params,
}: TenantServiceRequestsPageProps) {
  use(params);

  return (
    <div className="page tenant-portal-service-requests">
      <PageHeader
        title="Service Requests"
        subtitle="Submit and track your maintenance requests"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <div className="panel">
          <div className="panel-content">
            <div className="detail-empty-state">
              <i className="bx bx-wrench"></i>
              <h3>Service Requests Coming Soon</h3>
              <p>
                You will be able to submit and track maintenance requests here.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
