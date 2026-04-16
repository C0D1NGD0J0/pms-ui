"use client";

import { useAuth } from "@store/auth.store";
import { Banner } from "@components/Banner";
import React, { useState, use } from "react";
import { Loading } from "@components/Loading";
import { vendorService } from "@services/vendors";
import { CardGrid, Card } from "@components/Cards";
import { useGetVendor } from "@users/vendors/hooks";
import { useNotification } from "@hooks/useNotification";
import { ListItem } from "@components/ListItem/ListItem";
import { PageHeader } from "@components/PageElements/Header";
import { PanelsWrapper, PanelContent, PanelHeader, Panel } from "@components/Panel";

import { PayoutSetupModal } from "../components/PayoutSetupModal";

interface VendorDashboardPageProps {
  params: Promise<{ uid: string }>;
}

export default function VendorDashboardPage({
  params,
}: VendorDashboardPageProps) {
  const { uid } = use(params);
  const { client, user } = useAuth();
  const { openNotification } = useNotification();
  const cuid = client?.cuid ?? "";
  const vuid = user?.vendorInfo?.vuid ?? uid;

  const showPayoutBanner =
    user?.client?.vendorPayoutMode === "express" &&
    user?.vendorInfo?.isPrimaryVendor === true &&
    !user?.vendorInfo?.payoutAccount?.isSetup;

  const [showSetupModal, setShowSetupModal] = useState(false);
  const [isInitiating, setIsInitiating] = useState(false);

  const { vendor, isLoading } = useGetVendor(cuid, uid);

  const initiateAndRedirect = async () => {
    if (!cuid || !vuid) return;
    setIsInitiating(true);
    try {
      await vendorService.initiatePayoutOnboarding(cuid, vuid);

      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const returnUrl = `${origin}/vendors/${uid}/payout-setup?status=return`;
      const refreshUrl = `${origin}/vendors/${uid}/payout-setup?status=refresh`;

      const linkRes = await vendorService.getPayoutOnboardingLink(
        cuid,
        vuid,
        returnUrl,
        refreshUrl
      );

      if (linkRes.data?.url) {
        window.location.href = linkRes.data.url;
      } else {
        setIsInitiating(false);
        openNotification(
          "error",
          "Setup failed",
          "Failed to generate onboarding link. Please try again."
        );
      }
    } catch {
      setIsInitiating(false);
      openNotification(
        "error",
        "Setup failed",
        "Something went wrong. Please try again."
      );
    }
  };

  if (isLoading) {
    return <Loading description="Loading your dashboard..." size="regular" />;
  }

  const stats = vendor?.vendorInfo?.stats;
  const info = vendor?.vendorInfo;
  const companyName =
    info?.companyName || vendor?.profile?.fullName || "Vendor";

  const businessInfoItems = info
    ? [
        { icon: "bx-briefcase", label: "Business Type", value: info.businessType ?? "N/A" },
        { icon: "bx-history", label: "Years in Business", value: String(info.yearsInBusiness ?? "N/A") },
        { icon: "bx-id-card", label: "Registration #", value: info.registrationNumber ?? "N/A" },
        { icon: "bx-check-circle", label: "Completed Jobs", value: String(stats?.completedJobs ?? 0) },
        { icon: "bx-loader-circle", label: "Active Jobs", value: String(stats?.activeJobs ?? 0) },
        { icon: "bx-time", label: "Response Time", value: stats?.responseTime ?? "N/A" },
      ]
    : [];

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
                variant: "primary",
                onClick: () => setShowSetupModal(true),
              },
            ]}
          />
        )}

        <CardGrid cols={3}>
          <Card
            label="Completed Jobs"
            value={stats?.completedJobs ?? 0}
            color="success"
            icon={<i className="bx bx-briefcase-alt" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="Active Jobs"
            value={stats?.activeJobs ?? 0}
            icon={<i className="bx bx-loader-circle" />}
            trend={{ value: "In progress", direction: "neutral" }}
          />
          <Card
            label="Years in Business"
            value={info?.yearsInBusiness ?? 0}
            icon={<i className="bx bx-history" />}
            trend={{ value: "Experience", direction: "neutral" }}
          />
          <Card
            label="Rating"
            value={stats?.rating ?? "N/A"}
            icon={<i className="bx bx-star" />}
            trend={{ value: "Average score", direction: "neutral" }}
          />
          <Card
            label="On-Time Rate"
            value={stats?.onTimeRate ?? "N/A"}
            color="success"
            icon={<i className="bx bx-check-circle" />}
            trend={{ value: "Reliability", direction: "neutral" }}
          />
          <Card
            label="Response Time"
            value={stats?.responseTime ?? "N/A"}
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
        onSetup={initiateAndRedirect}
      />
    </div>
  );
}
