"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useGetClientTenant } from "@users/tenants/hooks";
import { PageHeader } from "@components/PageElements/Header";

interface TenantDashboardPageProps {
  params: Promise<{ uid: string }>;
}

const formatCurrency = (amountInCents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format((amountInCents || 0) / 100);

const formatDate = (dateString: string | Date | null | undefined) => {
  if (!dateString) return "N/A";
  try {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return "N/A";
  }
};

export default function TenantDashboardPage({
  params,
}: TenantDashboardPageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { tenant, isLoading } = useGetClientTenant(cuid, uid, ["lease"]);

  if (isLoading) {
    return <Loading description="Loading your dashboard..." size="regular" />;
  }

  const activeLeases = tenant?.tenantInfo?.activeLeases || [];
  const activeLease = activeLeases[0];
  const metrics = tenant?.tenantMetrics;

  const metricCards = [
    {
      icon: "bx bx-dollar-circle",
      label: "Total Rent Paid",
      value: formatCurrency(metrics?.totalRentPaid || 0),
    },
    {
      icon: "bx bx-check-circle",
      label: "On-Time Rate",
      value: `${metrics?.onTimePaymentRate || 0}%`,
    },
    {
      icon: "bx bx-time",
      label: "Avg Payment Delay",
      value: `${metrics?.averagePaymentDelay || 0} days`,
    },
    {
      icon: "bx bx-wrench",
      label: "Maintenance Requests",
      value: metrics?.totalMaintenanceRequests ?? 0,
    },
  ];

  return (
    <div className="page tenant-portal-dashboard">
      <PageHeader
        title={`Welcome back, ${tenant?.profile?.firstName || "Tenant"}`}
        subtitle="Here's a summary of your tenancy"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <div className="metrics-grid">
          {metricCards.map((card) => (
            <div key={card.label} className="metric-card">
              <i className={`${card.icon} metric-icon`}></i>
              <span className="metric-value">{card.value}</span>
              <span className="metric-label">{card.label}</span>
            </div>
          ))}
        </div>

        {activeLease ? (
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">Active Lease</h3>
              <span className="badge success">Active</span>
            </div>
            <div className="panel-content">
              <div className="metrics-grid">
                {[
                  {
                    label: "Property",
                    value: activeLease.propertyAddress || "N/A",
                  },
                  {
                    label: "Unit",
                    value: activeLease.unitNumber || "N/A",
                  },
                  {
                    label: "Monthly Rent",
                    value: formatCurrency(activeLease.monthlyRent || 0),
                  },
                  {
                    label: "Lease Start",
                    value: formatDate(activeLease.startDate),
                  },
                  {
                    label: "Lease End",
                    value: formatDate(activeLease.endDate),
                  },
                  {
                    label: "Lease Number",
                    value:
                      activeLease.leaseNumber || activeLease.luid || "N/A",
                  },
                ].map((item) => (
                  <div key={item.label} className="metric-card">
                    <span className="metric-value">{item.value}</span>
                    <span className="metric-label">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="panel">
            <div className="panel-content">
              <div className="detail-empty-state">
                <i className="bx bx-file-blank"></i>
                <h3>No Active Lease</h3>
                <p>You do not have an active lease at this time.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
