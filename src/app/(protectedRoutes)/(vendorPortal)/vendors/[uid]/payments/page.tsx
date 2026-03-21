"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useGetVendor } from "@users/vendors/hooks";
import { PageHeader } from "@components/PageElements/Header";

interface VendorPaymentsPageProps {
  params: Promise<{ uid: string }>;
}

const formatCurrency = (value: string | number | undefined) => {
  if (!value) return "$0.00";
  if (typeof value === "string" && value.startsWith("$")) return value;
  const num = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(num || 0);
};

export default function VendorPaymentsPage({
  params,
}: VendorPaymentsPageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { vendor, isLoading } = useGetVendor(cuid, uid);

  if (isLoading) {
    return <Loading description="Loading your earnings..." size="regular" />;
  }

  const totalRevenue = vendor?.vendorInfo?.totalRevenue;
  const totalProjects = vendor?.vendorInfo?.totalProjects;
  const completedJobs = vendor?.vendorInfo?.stats?.completedJobs;

  const earningCards = [
    {
      icon: "bx bx-dollar-circle",
      label: "Total Revenue",
      value: formatCurrency(totalRevenue),
    },
    {
      icon: "bx bx-briefcase",
      label: "Total Projects",
      value: totalProjects ?? 0,
    },
    {
      icon: "bx bx-check-circle",
      label: "Completed Jobs",
      value: completedJobs ?? 0,
    },
  ];

  return (
    <div className="page vendor-portal-payments">
      <PageHeader
        title="My Earnings"
        subtitle="Your revenue and payment history"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <div className="metrics-grid">
          {earningCards.map((card) => (
            <div key={card.label} className="metric-card">
              <i className={`${card.icon} metric-icon`}></i>
              <span className="metric-value">{String(card.value)}</span>
              <span className="metric-label">{card.label}</span>
            </div>
          ))}
        </div>

        <div className="panel">
          <div className="panel-content">
            <div className="detail-empty-state">
              <i className="bx bx-receipt"></i>
              <h3>Detailed Earnings Coming Soon</h3>
              <p>
                Detailed invoice and payment records will appear here once the
                billing system is fully integrated.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
