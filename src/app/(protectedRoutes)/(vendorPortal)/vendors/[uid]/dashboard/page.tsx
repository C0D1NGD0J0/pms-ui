"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useGetVendor } from "@users/vendors/hooks";
import { PageHeader } from "@components/PageElements/Header";

interface VendorDashboardPageProps {
  params: Promise<{ uid: string }>;
}

export default function VendorDashboardPage({
  params,
}: VendorDashboardPageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { vendor, isLoading } = useGetVendor(cuid, uid);

  if (isLoading) {
    return <Loading description="Loading your dashboard..." size="regular" />;
  }

  const getVendorProp = (path: string, fallback: string | number = "N/A") =>
    path.split(".").reduce((obj: any, key) => obj?.[key], vendor) ?? fallback;

  const metricCards = [
    {
      icon: "bx bx-briefcase-alt",
      label: "Completed Jobs",
      value: getVendorProp("vendorInfo.stats.completedJobs", 0),
    },
    {
      icon: "bx bx-loader-circle",
      label: "Active Jobs",
      value: getVendorProp("vendorInfo.stats.activeJobs", 0),
    },
    {
      icon: "bx bx-star",
      label: "Rating",
      value: getVendorProp("vendorInfo.rating", "N/A"),
    },
    {
      icon: "bx bx-check-circle",
      label: "On-Time Rate",
      value: getVendorProp("vendorInfo.stats.onTimeRate", "N/A"),
    },
    {
      icon: "bx bx-time",
      label: "Response Time",
      value: getVendorProp("vendorInfo.stats.responseTime", "N/A"),
    },
    {
      icon: "bx bx-dollar-circle",
      label: "Total Revenue",
      value: getVendorProp("vendorInfo.totalRevenue", "$0"),
    },
  ];

  const companyName =
    getVendorProp("vendorInfo.companyName") ||
    getVendorProp("profile.fullName", "Vendor");

  return (
    <div className="page vendor-portal-dashboard">
      <PageHeader
        title={`Welcome back, ${vendor?.profile?.firstName || "Vendor"}`}
        subtitle={String(companyName)}
        withBreadcrumb={false}
      />

      <div className="page-content">
        <div className="metrics-grid">
          {metricCards.map((card) => (
            <div key={card.label} className="metric-card">
              <i className={`${card.icon} metric-icon`}></i>
              <span className="metric-value">{String(card.value)}</span>
              <span className="metric-label">{card.label}</span>
            </div>
          ))}
        </div>

        {vendor?.vendorInfo && (
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">Business Info</h3>
            </div>
            <div className="panel-content">
              <div className="metrics-grid">
                {[
                  {
                    label: "Business Type",
                    value: getVendorProp("vendorInfo.businessType"),
                  },
                  {
                    label: "Years in Business",
                    value: getVendorProp("vendorInfo.yearsInBusiness"),
                  },
                  {
                    label: "Registration #",
                    value: getVendorProp("vendorInfo.registrationNumber"),
                  },
                  {
                    label: "Total Projects",
                    value: getVendorProp("vendorInfo.totalProjects", "0"),
                  },
                  {
                    label: "Active Projects",
                    value: getVendorProp("vendorInfo.activeProjects", "0"),
                  },
                  {
                    label: "Repeat Rate",
                    value: getVendorProp("vendorInfo.stats.repeatRate", "N/A"),
                  },
                ].map((item) => (
                  <div key={item.label} className="metric-card">
                    <span className="metric-value">{String(item.value)}</span>
                    <span className="metric-label">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
