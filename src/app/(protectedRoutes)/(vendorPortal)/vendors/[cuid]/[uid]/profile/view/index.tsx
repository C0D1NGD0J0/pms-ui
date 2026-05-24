import React from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TabContainer } from "@components/Tab/components";
import { UserProfileHeader } from "@components/UserManagement";
import { VendorServicesTab, OverviewTab } from "@users/vendors/components/tabs";
import type {
  VendorDetailResponse,
  IProfileCompletion,
} from "@interfaces/user.interface";

interface VendorProfileViewProps {
  vendor: VendorDetailResponse | undefined;
  isLoading: boolean;
  fullName: string;
  initials: string;
  tags: Array<{ type: "employment"; label: string; icon: string }>;
  statistics: Record<string, string | number>;
  isPrimaryVendor: boolean;
  showRating: { rating: number; reviewCount: number } | undefined;
  completionData: IProfileCompletion | undefined;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  handleEditProfile: () => void;
}

export function VendorProfileView({
  vendor,
  isLoading,
  fullName,
  initials,
  tags,
  statistics,
  isPrimaryVendor,
  showRating,
  completionData,
  activeTab,
  setActiveTab,
  handleEditProfile,
}: VendorProfileViewProps) {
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

  const tabItems: TabItem[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <Icon name="bx-user" />,
      content: (
        <OverviewTab
          vendor={vendor}
          completionData={completionData}
          onEditProfile={isPrimaryVendor ? handleEditProfile : undefined}
        />
      ),
    },
    {
      id: "services",
      label: "Services",
      icon: <Icon name="bx-wrench" />,
      content: <VendorServicesTab vendor={vendor} />,
    },
  ];

  return (
    <div className="page profile-view vendor-portal-profile">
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
            isVisible: isPrimaryVendor,
            icon: <Icon name="bx-edit" />,
            onClick: handleEditProfile,
          }}
          secondaryAction={{
            label: "Back",
            isVisible: false,
            icon: <Icon name="bx-arrow-back" />,
            onClick: () => {},
          }}
          showRating={showRating}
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
