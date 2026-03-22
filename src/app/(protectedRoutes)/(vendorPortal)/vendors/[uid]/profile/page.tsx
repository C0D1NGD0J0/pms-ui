"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useGetVendor } from "@users/vendors/hooks";
import { PageHeader } from "@components/PageElements/Header";
import { VendorServicesTab, OverviewTab } from "@users/vendors/components/tabs";

interface VendorProfilePageProps {
  params: Promise<{ uid: string }>;
}

export default function VendorProfilePage({ params }: VendorProfilePageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { vendor, isLoading } = useGetVendor(cuid, uid);

  if (isLoading) {
    return <Loading description="Loading your profile..." size="regular" />;
  }

  if (!vendor) {
    return (
      <div className="page vendor-portal-profile">
        <PageHeader
          title="My Profile"
          subtitle="Your business profile and services"
          withBreadcrumb={false}
        />
        <div className="page-content">
          <div className="detail-empty-state">
            <i className="bx bx-user"></i>
            <h3>Profile Not Found</h3>
            <p>Unable to load your profile. Please try again later.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page vendor-portal-profile">
      <PageHeader
        title="My Profile"
        subtitle="Your business profile and services"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Business Overview</h3>
          </div>
          <div className="panel-content">
            <OverviewTab vendor={vendor} />
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Services & Pricing</h3>
          </div>
          <div className="panel-content">
            <VendorServicesTab vendor={vendor} />
          </div>
        </div>
      </div>
    </div>
  );
}
