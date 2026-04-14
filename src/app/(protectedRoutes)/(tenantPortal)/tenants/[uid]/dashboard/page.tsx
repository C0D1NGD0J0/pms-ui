"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { formatCurrency } from "@utils/currencyMapper";
import { ListItem } from "@components/ListItem/ListItem";
import { useGetClientTenant } from "@users/tenants/hooks";
import { PageHeader } from "@components/PageElements/Header";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface TenantDashboardPageProps {
  params: Promise<{ uid: string }>;
}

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

  const leaseInfoItems = activeLease
    ? [
        {
          icon: "bx-home",
          label: "Property",
          value: activeLease.propertyAddress || "N/A",
        },
        {
          icon: "bx-door-open",
          label: "Unit",
          value: activeLease.unitNumber || "N/A",
        },
        {
          icon: "bx-dollar-circle",
          label: "Monthly Rent",
          value: formatCurrency(activeLease.monthlyRent || 0),
        },
        {
          icon: "bx-calendar-check",
          label: "Lease Start",
          value: activeLease.startDate
            ? formatDate(String(activeLease.startDate), {
                displayFormat: "shortMonth",
              })
            : "N/A",
        },
        {
          icon: "bx-calendar-x",
          label: "Lease End",
          value: activeLease.endDate
            ? formatDate(String(activeLease.endDate), {
                displayFormat: "shortMonth",
              })
            : "N/A",
        },
        {
          icon: "bx-file",
          label: "Lease Number",
          value: activeLease.leaseNumber || activeLease.luid || "N/A",
        },
      ]
    : [];

  return (
    <div className="page tenant-portal-dashboard">
      <PageHeader
        title={`Welcome back, ${tenant?.profile?.firstName || "Tenant"}`}
        subtitle="Here's a summary of your tenancy"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <CardGrid cols={4}>
          <Card
            label="Total Rent Paid"
            value={formatCurrency(metrics?.totalRentPaid || 0)}
            color="success"
            icon={<i className="bx bx-dollar-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="On-Time Rate"
            value={`${metrics?.onTimePaymentRate || 0}%`}
            color="success"
            icon={<i className="bx bx-check-circle" />}
            trend={{ value: "Payment reliability", direction: "neutral" }}
          />
          <Card
            label="Avg Payment Delay"
            value={`${metrics?.averagePaymentDelay || 0} days`}
            icon={<i className="bx bx-time" />}
            trend={{ value: "Average delay", direction: "neutral" }}
          />
          <Card
            label="Maintenance Requests"
            value={metrics?.totalMaintenanceRequests ?? 0}
            icon={<i className="bx bx-wrench" />}
            trend={{ value: "All time", direction: "neutral" }}
          />
        </CardGrid>

        {activeLease ? (
          <PanelsWrapper>
            <Panel>
              <PanelHeader header={{ title: "Active Lease" }} />
              <PanelContent>
                <div className="info-list">
                  {leaseInfoItems.map((item) => (
                    <ListItem
                      key={item.label}
                      variant="info"
                      icon={item.icon}
                      title={item.label}
                      subtitle={item.value}
                    />
                  ))}
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        ) : (
          <PanelsWrapper>
            <Panel>
              <PanelContent>
                <div className="detail-empty-state">
                  <i className="bx bx-file-blank"></i>
                  <h3>No Active Lease</h3>
                  <p>You do not have an active lease at this time.</p>
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        )}
      </div>
    </div>
  );
}
