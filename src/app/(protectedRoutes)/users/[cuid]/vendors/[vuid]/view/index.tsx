import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { Skeleton } from "@components/Skeleton";
import { Button } from "@components/FormElements";
import { TabItem } from "@components/Tab/interface";
import { PageHeader } from "@components/PageElements";
import { TabContainer } from "@components/Tab/components";
import { UserProfileHeader } from "@components/UserManagement";
import { DocumentsTab, ContactTab } from "@components/UserDetail";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";

import { useGetVendorReviews, useGetVendor } from "../../hooks";
import {
  VendorUsersTab,
  OverviewTab,
  ProjectsTab,
  ReviewsTab,
} from "../../components/tabs";

type VendorType = NonNullable<ReturnType<typeof useGetVendor>["vendor"]>;

interface VendorDetailViewProps {
  cuid: string;
  vuid: string;
  vendor: VendorType | null | undefined;
  isLoading: boolean;
  error: Error | null;
  activeTab: string;
  canEditVendor: boolean;
  breadcrumbItems: Array<{ title: string; href?: string }>;
  errorBreadcrumbItems: Array<{ title: string; href?: string }>;
  onBack: () => void;
  onEdit: () => void;
  onSendMessage: () => void;
  onTabChange: (tabId: string) => void;
}

export function VendorDetailView({
  cuid,
  vuid,
  vendor,
  isLoading,
  error,
  activeTab,
  canEditVendor,
  breadcrumbItems,
  errorBreadcrumbItems,
  onBack,
  onEdit,
  onSendMessage,
  onTabChange,
}: VendorDetailViewProps) {
  const {
    reviews,
    averageRating,
    reviewCount,
    isLoading: reviewsLoading,
  } = useGetVendorReviews(cuid, vuid);

  const getVendorFieldProperties = (
    path: string,
    fallback: any = "N/A"
  ): any => {
    return (
      path.split(".").reduce((obj: any, key) => obj?.[key], vendor) || fallback
    );
  };

  const { hasFeature } = useEntitlements();

  const tabItems: TabItem[] = useMemo(() => {
    if (!vendor) return [];
    return [
      {
        id: "overview",
        label: "Overview",
        icon: <Icon name="bx-user" />,
        content: <OverviewTab vendor={vendor} />,
      },
      {
        id: "users",
        label: "Team Members",
        icon: <Icon name="bx-users" />,
        isHidden:
          vendor.userType === "vendor" && vendor.vendorInfo?.isLinkedAccount,
        content: <VendorUsersTab cuid={cuid} vuid={vuid} />,
      },
      {
        id: "projects",
        // Hidden when the plan doesn't include this feature
        isHidden: !hasFeature("maintenanceRequestService"),
        label: "Projects",
        icon: <Icon name="bx-briefcase" />,
        content: (
          <ProjectsTab
            cuid={cuid}
            uid={vuid}
            vendorName={vendor.vendorInfo?.companyName}
          />
        ),
      },
      {
        id: "reviews",
        label: "Reviews",
        icon: <Icon name="bx-star" />,
        content: <ReviewsTab reviews={reviews} isLoading={reviewsLoading} />,
      },
      {
        id: "documents",
        label: "Documents",
        icon: <Icon name="bx-file" />,
        content: <DocumentsTab userType="vendor" />,
      },
      {
        id: "contact",
        label: "Contact",
        icon: <Icon name="bx-phone" />,
        content: (
          <ContactTab
            userType="vendor"
            contactInfo={{
              primary: {
                name: getVendorFieldProperties("profile.fullName"),
                phone: getVendorFieldProperties("profile.phoneNumber"),
                email: getVendorFieldProperties("profile.email"),
              },
              emergency: vendor.vendorInfo?.contactPerson
                ? {
                    name: getVendorFieldProperties(
                      "vendorInfo.contactPerson.name"
                    ),
                    phone: getVendorFieldProperties(
                      "vendorInfo.contactPerson.phone"
                    ),
                    relationship: getVendorFieldProperties(
                      "vendorInfo.contactPerson.jobTitle"
                    ),
                  }
                : undefined,
              manager: {
                name: getVendorFieldProperties(
                  "vendorInfo.contactPerson.name",
                  ""
                ),
                title: getVendorFieldProperties(
                  "vendorInfo.contactPerson.jobTitle",
                  ""
                ),
                phone: getVendorFieldProperties(
                  "vendorInfo.contactPerson.phone",
                  ""
                ),
                email: getVendorFieldProperties(
                  "vendorInfo.contactPerson.email",
                  ""
                ),
              },
            }}
          />
        ),
      },
    ];
  }, [hasFeature, vendor, canEditVendor, cuid, vuid]);

  if (isLoading) {
    return <Loading description="Loading vendor details..." size="regular" />;
  }

  if (!vendor) {
    return (
      <div className="page">
        <PageHeader
          title="Vendor Not Found"
          subtitle={error?.message || "Unable to load vendor details."}
          withBreadcrumb={true}
          breadcrumbItems={errorBreadcrumbItems}
          headerBtn={
            <Button
              className="btn btn-default"
              label="Back"
              icon={<Icon name="bx-arrow-back" />}
              onClick={onBack}
            />
          }
        />
        <Skeleton type="card" paragraph={{ rows: 4 }} />
      </div>
    );
  }

  const vendorTags = [
    ...vendor.profile?.roles.map((role: string) => ({
      type: "employment" as const,
      label: role.charAt(0).toUpperCase() + role.slice(1),
      icon: "bx bx-user-check",
    })),
    ...(vendor.vendorInfo?.tags || []).map((tag: string) => ({
      type: "achievement" as const,
      label: tag,
      icon: "bx bx-award",
    })),
  ];

  const statistics: Record<string, string | number> = vendor.vendorInfo
    ? {
        "Completed Jobs": getVendorFieldProperties(
          "vendorInfo.stats.completedJobs",
          "0"
        ),
        "Active Jobs": getVendorFieldProperties(
          "vendorInfo.stats.activeJobs",
          "0"
        ),
        Rating: `${getVendorFieldProperties("vendorInfo.stats.rating", "0")} / 5`,
        "Response Time": getVendorFieldProperties(
          "vendorInfo.stats.responseTime",
          "N/A"
        ),
        "Years in Business": getVendorFieldProperties(
          "vendorInfo.yearsInBusiness",
          "0"
        ),
      }
    : {
        "Completed Jobs": "0",
        "Active Jobs": "0",
        Rating: "N/A",
        "On Time Rate": "N/A",
        "Response Time": "N/A",
        "Years in Business": "N/A",
      };

  return (
    <div className="page">
      <PageHeader
        title=""
        subtitle=""
        withBreadcrumb={true}
        breadcrumbItems={breadcrumbItems}
        headerBtn={
          <div className="flex-row gap-xs">
            {canEditVendor && (
              <Button
                className="btn btn-outline"
                label="Edit"
                icon={<Icon name="bx-edit-alt" />}
                onClick={onEdit}
              />
            )}
            <Button
              className="btn btn-default"
              label="Back"
              icon={<Icon name="bx-arrow-back" />}
              onClick={onBack}
            />
          </div>
        }
      />

      <div className="employee-container">
        <UserProfileHeader
          user={{
            personalInfo: {
              fullName: getVendorFieldProperties("profile.fullName"),
              initials: `${getVendorFieldProperties("profile.firstName")?.[0] || ""}${
                getVendorFieldProperties("profile.lastName")?.[0] || ""
              }`,
              avatar: getVendorFieldProperties("profile.avatar.url"),
            },
            status: getVendorFieldProperties("profile.isActive")
              ? "active"
              : "inactive",
            metaInfo: {
              primary: getVendorFieldProperties(
                "vendorInfo.companyName",
                getVendorFieldProperties("profile.fullName", "Vendor")
              ),
              secondary:
                getVendorFieldProperties(
                  "vendorInfo.businessType",
                  "service provider"
                )
                  .charAt(0)
                  .toUpperCase() +
                getVendorFieldProperties(
                  "vendorInfo.businessType",
                  "service provider"
                ).slice(1),
              tertiary: `Reg #: ${getVendorFieldProperties(
                "vendorInfo.registrationNumber"
              )} • ${getVendorFieldProperties(
                "vendorInfo.yearsInBusiness",
                "0"
              )} Years in Business`,
            },
            tags: vendorTags,
            statistics: statistics,
          }}
          primaryAction={null}
          secondaryAction={{
            isVisible: true,
            label: "Send Message",
            icon: <Icon name="bx-message" />,
            isDisabled: false,
            onClick: onSendMessage,
          }}
          showRating={{
            rating: averageRating,
            reviewCount: reviewCount,
          }}
        />

        <div className="employee-tabs">
          <TabContainer
            variant="profile"
            tabItems={tabItems}
            defaultTab={activeTab}
            onChange={onTabChange}
            scrollOnChange={false}
            ariaLabel="Vendor information tabs"
          />
        </div>
      </div>
    </div>
  );
}
