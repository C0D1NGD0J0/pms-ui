import React from "react";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { CardGrid, Card } from "@components/Cards";
import { ListItem } from "@components/ListItem/ListItem";
import { PageHeader } from "@components/PageElements/Header";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { PayoutSetupModal } from "../components/PayoutSetupModal";
import type { useVendorDashboardLogic } from "../hooks/useVendorDashboardLogic";

type VendorDashboardLogic = ReturnType<typeof useVendorDashboardLogic>;

export function VendorDashboardView({
  vendor,
  isLoading,
  stats,
  info,
  companyName,
  businessInfoItems,
  showPayoutBanner,
  showSetupModal,
  setShowSetupModal,
  initiateOnboarding,
  isInitiating,
}: VendorDashboardLogic) {
  if (isLoading) {
    return <Loading description="Loading your dashboard..." size="regular" />;
  }

  return (
    <div className="page vendor-portal-dashboard">
      <PageHeader
        title={`Welcome back, ${vendor?.profile?.firstName || "Vendor"}`}
        subtitle={companyName}
        withBreadcrumb={false}
      />

      <div className="page-content">
        {showPayoutBanner && (
          <Banner
            type="warning"
            icon="bx-credit-card"
            title="Payout account setup required"
            description="Complete your payout account setup to receive payments for completed jobs."
            actions={[
              {
                label: "Set up now",
                variant: "primary" as const,
                onClick: () => setShowSetupModal(true),
              },
            ]}
          />
        )}

        <CardGrid cols={3}>
          <Card
            label="Completed Jobs"
            value={stats?.completedJobs ?? 0}
            color={(stats?.completedJobs ?? 0) > 0 ? "success" : "primary"}
            icon={<i className="bx bx-briefcase-alt" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="Active Jobs"
            value={stats?.activeJobs ?? 0}
            color={(stats?.activeJobs ?? 0) > 0 ? "info" : "primary"}
            icon={<i className="bx bx-loader-circle" />}
            trend={{ value: "In progress", direction: "neutral" }}
          />
          <Card
            label="Years in Business"
            value={info?.yearsInBusiness ?? 0}
            color="info"
            icon={<i className="bx bx-history" />}
            trend={{ value: "Experience", direction: "neutral" }}
          />
          <Card
            label="Rating"
            value={stats?.rating ?? "N/A"}
            color={
              !stats?.rating
                ? "primary"
                : parseFloat(String(stats.rating)) >= 4
                  ? "success"
                  : parseFloat(String(stats.rating)) >= 3
                    ? "warning"
                    : "danger"
            }
            icon={<i className="bx bx-star" />}
            trend={{ value: "Average score", direction: "neutral" }}
          />
          <Card
            label="On-Time Rate"
            value={stats?.onTimeRate ?? "N/A"}
            color={
              !stats?.onTimeRate
                ? "primary"
                : parseFloat(String(stats.onTimeRate)) >= 90
                  ? "success"
                  : parseFloat(String(stats.onTimeRate)) >= 70
                    ? "warning"
                    : "danger"
            }
            icon={<i className="bx bx-check-circle" />}
            trend={{ value: "Reliability", direction: "neutral" }}
          />
          <Card
            label="Response Time"
            value={stats?.responseTime ?? "N/A"}
            color="info"
            icon={<i className="bx bx-time" />}
            trend={{ value: "Average", direction: "neutral" }}
          />
        </CardGrid>

        {info && businessInfoItems.length > 0 && (
          <PanelsWrapper>
            <Panel>
              <PanelHeader header={{ title: "Business Info" }} />
              <PanelContent>
                <div className="info-list">
                  {businessInfoItems.map((item) => (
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
        )}
      </div>

      <PayoutSetupModal
        isOpen={showSetupModal}
        isInitiating={isInitiating}
        onClose={() => setShowSetupModal(false)}
        onSetup={initiateOnboarding}
      />
    </div>
  );
}
