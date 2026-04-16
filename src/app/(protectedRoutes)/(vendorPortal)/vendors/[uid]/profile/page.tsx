"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import React, { useState, use } from "react";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { useGetVendor } from "@users/vendors/hooks";
import { EmptyState } from "@components/EmptyState";
import { TabContainer } from "@components/Tab/components";
import { PageHeader } from "@components/PageElements/Header";
import { UserProfileHeader } from "@components/UserManagement";
import { VendorServicesTab, OverviewTab } from "@users/vendors/components/tabs";

interface VendorProfilePageProps {
  params: Promise<{ uid: string }>;
}

export default function VendorProfilePage({ params }: VendorProfilePageProps) {
  const { uid } = use(params);
  const router = useRouter();
  const { client, user } = useAuth();
  const cuid = client?.cuid ?? "";
  const [activeTab, setActiveTab] = useState("overview");

  const { vendor, isLoading } = useGetVendor(cuid, uid);

  if (isLoading) {
    return <Loading description="Loading your profile..." size="regular" />;
  }

  if (!vendor) {
    return (
      <EmptyState
        type="error"
        title="Profile Not Found"
        description="Unable to load your profile. Please try again later."
      />
    );
  }

  const profile = vendor.profile;
  const vendorInfo = vendor.vendorInfo;

  const fullName =
    profile?.fullName ||
    `${profile?.firstName ?? ""} ${profile?.lastName ?? ""}`.trim() ||
    "N/A";

  const initials =
    `${profile?.firstName?.[0] ?? ""}${profile?.lastName?.[0] ?? ""}`.toUpperCase() ||
    "?";

  const tags = [
    {
      type: "employment" as const,
      label: "Vendor",
      icon: "bx bx-user-check",
    },
    ...(vendorInfo?.businessType
      ? [
          {
            type: "employment" as const,
            label: vendorInfo.businessType,
            icon: "bx bx-briefcase",
          },
        ]
      : []),
  ];

  const statistics: Record<string, string | number> = {
    "Completed Jobs": vendorInfo?.stats?.completedJobs ?? 0,
    "Active Jobs": vendorInfo?.stats?.activeJobs ?? 0,
    Rating: vendorInfo?.stats?.rating
      ? `${vendorInfo.stats.rating} / 5`
      : "N/A",
    "On-Time Rate": vendorInfo?.stats?.onTimeRate || "N/A",
  };

  const tabItems: TabItem[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <i className="bx bx-user" />,
      content: <OverviewTab vendor={vendor} />,
    },
    {
      id: "services",
      label: "Services",
      icon: <i className="bx bx-wrench" />,
      content: <VendorServicesTab vendor={vendor} />,
    },
  ];

  return (
    <div className="page profile-view">
      <PageHeader title="" subtitle="" withBreadcrumb={false} />

      <div className="employee-container">
        <UserProfileHeader
          user={{
            personalInfo: {
              fullName,
              initials,
              avatar: profile?.avatar?.url,
            },
            status: profile?.isActive ? "active" : "inactive",
            metaInfo: {
              primary: vendorInfo?.companyName || "Vendor",
              secondary: vendorInfo?.businessType || undefined,
              tertiary: vendorInfo?.yearsInBusiness
                ? `${vendorInfo.yearsInBusiness} years in business`
                : undefined,
            },
            tags,
            statistics,
          }}
          primaryAction={{
            label: "Edit Profile",
            isVisible: user?.vendorInfo?.isPrimaryVendor === true,
            icon: <i className="bx bx-edit" />,
            onClick: () => router.push(`/vendors/${uid}/account/edit`),
          }}
          secondaryAction={{
            label: "Back",
            isVisible: false,
            icon: <i className="bx bx-arrow-back" />,
            onClick: () => {},
          }}
          showRating={
            vendorInfo?.stats?.rating
              ? {
                  rating: Number(vendorInfo.stats.rating),
                  reviewCount: vendorInfo.stats.completedJobs ?? 0,
                }
              : undefined
          }
        />

        <div className="employee-tabs">
          <TabContainer
            variant="profile"
            tabItems={tabItems}
            defaultTab={activeTab}
            onChange={setActiveTab}
            scrollOnChange={false}
            ariaLabel="Vendor profile tabs"
          />
        </div>
      </div>
    </div>
  );
}
