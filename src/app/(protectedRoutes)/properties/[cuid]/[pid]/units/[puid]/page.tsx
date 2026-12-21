"use client";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { formatCurrency } from "@utils/index";
import { Skeleton } from "@components/Skeleton";
import React, { useState, useMemo } from "react";
import { Button } from "@components/FormElements";
import { TabItem } from "@components/Tab/interface";
import { PageHeader } from "@components/PageElements";
import { withClientAccess } from "@hooks/permissionHOCs";
import { TabContainer } from "@components/Tab/components";
import { useFacilityAccess } from "@hooks/useFacilityAccess";
import { useSearchParams, useRouter } from "next/navigation";
import { UserProfileHeader } from "@components/UserManagement";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import { PendingChangesBanner } from "@components/PendingChangesBanner";
import { getTabDepartments, filterTabsByPlan } from "@utils/permissions";
import { PendingChangesReviewModal } from "@components/PendingChangesReviewModal";

import { useGetUnit } from "./hooks/useGetUnit";
import { useUnitApproval } from "./hooks/useUnitApproval";
import {
  UnitInspectionsTab,
  UnitOverviewTab,
  UnitPaymentsTab,
  UnitDetailsTab,
  UnitOwnerTab,
  UnitLeaseTab,
} from "./components";

interface UnitDetailPageProps {
  params: Promise<{ cuid: string; pid: string; puid: string }>;
}

const UnitDetailPage = ({ params }: UnitDetailPageProps) => {
  const router = useRouter();
  const { cuid, pid, puid } = React.use(params);
  // Links such as the facility summary open a tab directly with ?tab=
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(
    searchParams.get("tab") ?? "overview"
  );
  const [isChangesModalOpen, setIsChangesModalOpen] = useState(false);

  const { unit, isLoading } = useGetUnit(cuid, pid, puid);
  const permission = useUnifiedPermissions();
  const { approveChanges, rejectChanges, isReviewing } = useUnitApproval(
    cuid,
    pid,
    puid
  );

  const hideFinancials =
    permission.isStaff && permission.inDepartment(["security", "maintenance"]);

  const { hasFeature } = useEntitlements();
  const { walletOn: facilityWalletOn } = useFacilityAccess();

  const tabItems: TabItem[] = useMemo(() => {
    if (!unit) return [];
    return [
      {
        id: "overview",
        label: "Overview",
        icon: <Icon name="bx-home-circle" />,
        content: <UnitOverviewTab unit={unit} cuid={cuid} />,
      },
      {
        id: "details",
        label: "Details",
        icon: <Icon name="bx-list-ul" />,
        content: <UnitDetailsTab unit={unit} />,
      },
      {
        id: "lease",
        label: "Lease",
        icon: <Icon name="bx-file-blank" />,
        content: <UnitLeaseTab unit={unit} cuid={cuid} puid={puid} />,
      },
      {
        id: "payments",
        label: "Payments",
        icon: <Icon name="bx-dollar" />,
        content: <UnitPaymentsTab unit={unit} cuid={cuid} puid={puid} />,
      },
      {
        id: "inspections",
        label: "Inspections & Media",
        icon: <Icon name="bx-camera" />,
        content: <UnitInspectionsTab unit={unit} />,
      },
      ...(facilityWalletOn
        ? [
            {
              // "facility" id: plan + department gating come from TAB_PLAN_FEATURES/TAB_DEPARTMENT_ACCESS
              id: "facility",
              label: "Owner & Billing",
              icon: <Icon name="bx-droplet" />,
              content: (
                <UnitOwnerTab
                  cuid={cuid}
                  pid={pid}
                  puid={puid}
                  canManage={permission.isManagerOrAbove}
                />
              ),
            },
          ]
        : []),
    ];
  }, [unit, cuid, pid, puid, facilityWalletOn, permission.isManagerOrAbove]);

  const planTabs = filterTabsByPlan(tabItems, hasFeature);
  const visibleTabs = permission.isStaff
    ? planTabs.filter((tab) => {
        const depts = getTabDepartments(tab.id);
        return depts === null || permission.inDepartment(depts);
      })
    : planTabs;

  const breadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Properties", href: `/properties/${cuid}` },
    { title: "Property", href: `/properties/${cuid}/${pid}` },
    { title: unit ? `Unit ${unit.unitNumber}` : "Unit Details" },
  ];

  if (isLoading && !unit) {
    return <Loading description="Loading unit details..." size="regular" />;
  }

  if (!unit) {
    return (
      <div className="page unit-detail">
        <PageHeader
          title="Unit Not Found"
          subtitle="Unable to load unit details."
          withBreadcrumb={true}
          breadcrumbItems={[
            { title: "Dashboard", href: "/dashboard" },
            { title: "Properties", href: `/properties/${cuid}` },
            { title: "Property", href: `/properties/${cuid}/${pid}` },
            { title: "Unit Details" },
          ]}
          headerBtn={
            <Button
              className="btn btn-default"
              label="Back"
              icon={<Icon name="bx-arrow-back" />}
              onClick={() => router.back()}
            />
          }
        />
        <div className="tenant-container">
          <Skeleton type="card" paragraph={{ rows: 4 }} />
        </div>
      </div>
    );
  }

  const activeLease =
    unit.currentLease && typeof unit.currentLease === "object"
      ? (unit.currentLease as any)
      : null;
  // "Inactive" only for a unit taken off the market; a vacant unit isn't inactive
  const profileStatus =
    activeLease?.status === "active" || unit.status === "occupied"
      ? ("active" as const)
      : unit.status === "inactive"
        ? ("inactive" as const)
        : undefined;

  const isOccupied = activeLease?.status === "active";
  const occupancyLabel = isOccupied
    ? "Occupied"
    : (unit.status?.charAt(0).toUpperCase() ?? "") +
      (unit.status?.slice(1) ?? "");

  const tenantInfo = activeLease?.tenantId;
  const tenantName =
    tenantInfo && typeof tenantInfo === "object"
      ? [
          // Names come from the tenant's profile (populated by the unit endpoint)
          tenantInfo.profile?.personalInfo?.firstName ??
            tenantInfo.personalInfo?.firstName,
          tenantInfo.profile?.personalInfo?.lastName ??
            tenantInfo.personalInfo?.lastName,
        ]
          .filter(Boolean)
          .join(" ") ||
        tenantInfo.email ||
        null
      : null;

  const tags = [
    {
      type: "employment" as const,
      label: unit.unitType?.replace(/_/g, " ") || "Unit",
      icon: "bx bx-category",
    },
    {
      type: "achievement" as const,
      label: occupancyLabel,
      icon: isOccupied ? "bx bx-check-circle" : "bx bx-info-circle",
    },
  ];

  const specParts: string[] = [];
  if (unit.specifications?.bedrooms)
    specParts.push(`${unit.specifications.bedrooms} bed`);
  if (unit.specifications?.bathrooms)
    specParts.push(`${unit.specifications.bathrooms} bath`);
  if (unit.specifications?.totalArea)
    specParts.push(`${unit.specifications.totalArea} sq ft`);

  const rentAmount =
    activeLease?.fees?.rentAmount ?? unit.fees?.rentAmount ?? 0;
  const rentCurrency =
    activeLease?.fees?.currency ?? unit.fees?.currency ?? "USD";

  const statistics: Record<string, string | number> = {
    ...(hideFinancials
      ? {}
      : { "Rent/mo": formatCurrency(rentAmount, rentCurrency) }),
    Floor: unit.floor || 1,
    ...(unit.specifications?.bedrooms
      ? { Bedrooms: unit.specifications.bedrooms }
      : {}),
    ...(unit.specifications?.bathrooms
      ? { Bathrooms: unit.specifications.bathrooms }
      : {}),
    ...(unit.specifications?.totalArea
      ? { "Sq Ft": unit.specifications.totalArea }
      : {}),
    ...(!hideFinancials && tenantName ? { Tenant: tenantName } : {}),
  };

  return (
    <div className="page unit-detail">
      <PageHeader
        title=""
        subtitle=""
        withBreadcrumb={true}
        breadcrumbItems={breadcrumbItems}
        headerBtn={
          <div className="flex-row">
            <Button
              className="btn btn-default"
              label="Back"
              icon={<Icon name="bx-arrow-back" />}
              onClick={() => router.back()}
            />
          </div>
        }
      />

      {unit.pendingChangesPreview && (
        <PendingChangesBanner
          entityType="unit"
          pendingChanges={unit.pendingChangesPreview}
          onViewChanges={() => setIsChangesModalOpen(true)}
        />
      )}

      <div className="tenant-container">
        <UserProfileHeader
          user={{
            personalInfo: {
              fullName: `Unit ${unit.unitNumber}`,
              initials: unit.unitNumber,
            },
            status: profileStatus,
            metaInfo: {
              primary: unit.unitType?.replace(/_/g, " ") || "Unit",
              secondary: `Floor ${unit.floor || 1}`,
              tertiary: specParts.length ? specParts.join(" · ") : undefined,
            },
            tags,
            statistics,
          }}
          primaryAction={{
            isVisible: true,
            label: "View Property",
            icon: <Icon name="bx-buildings" />,
            onClick: () => router.push(`/properties/${cuid}/${pid}`),
          }}
          secondaryAction={{
            isVisible: !hideFinancials && !!activeLease,
            label: "View Lease",
            icon: <Icon name="bx-file-blank" />,
            onClick: () => setActiveTab("lease"),
          }}
        />

        <div className="tenant-tabs">
          <TabContainer
            variant="profile"
            tabItems={visibleTabs}
            defaultTab={activeTab}
            onChange={setActiveTab}
            scrollOnChange={false}
            ariaLabel="Unit information tabs"
          />
        </div>
      </div>

      {unit.pendingChangesPreview && (
        <PendingChangesReviewModal
          visible={isChangesModalOpen}
          entityType="unit"
          entity={unit}
          pendingChanges={unit.pendingChangesPreview}
          onSuccess={() => setIsChangesModalOpen(false)}
          onCancel={() => setIsChangesModalOpen(false)}
          onApprove={approveChanges}
          onReject={rejectChanges}
          isLoading={isReviewing}
        />
      )}
    </div>
  );
};

export default withClientAccess(UnitDetailPage, { navKey: "properties" });
