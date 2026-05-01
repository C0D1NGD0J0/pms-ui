"use client";
import { useRouter } from "next/navigation";
import { Loading } from "@components/Loading";
import { formatCurrency } from "@utils/index";
import { Skeleton } from "@components/Skeleton";
import React, { useState, useMemo } from "react";
import { Button } from "@components/FormElements";
import { TabItem } from "@components/Tab/interface";
import { withClientAccess } from "@hooks/permissionHOCs";
import { TabContainer } from "@components/Tab/components";
import { PageHeader } from "@components/PageElements/Header";
import { UserProfileHeader } from "@components/UserManagement";

import { useGetUnit } from "./hooks/useGetUnit";
import {
  UnitInspectionsTab,
  UnitOverviewTab,
  UnitPaymentsTab,
  UnitDetailsTab,
  UnitLeaseTab,
} from "./components";

interface UnitDetailPageProps {
  params: Promise<{ cuid: string; pid: string; puid: string }>;
}

const UnitDetailPage = ({ params }: UnitDetailPageProps) => {
  const router = useRouter();
  const { cuid, pid, puid } = React.use(params);
  const [activeTab, setActiveTab] = useState("overview");

  const { unit, isLoading } = useGetUnit(cuid, pid, puid);

  const tabItems: TabItem[] = useMemo(() => {
    if (!unit) return [];
    return [
      {
        id: "overview",
        label: "Overview",
        icon: <i className="bx bx-home-circle"></i>,
        content: <UnitOverviewTab unit={unit} cuid={cuid} />,
      },
      {
        id: "details",
        label: "Details",
        icon: <i className="bx bx-list-ul"></i>,
        content: <UnitDetailsTab unit={unit} />,
      },
      {
        id: "lease",
        label: "Lease",
        icon: <i className="bx bx-file-blank"></i>,
        content: <UnitLeaseTab unit={unit} cuid={cuid} puid={puid} />,
      },
      {
        id: "payments",
        label: "Payments",
        icon: <i className="bx bx-dollar"></i>,
        content: <UnitPaymentsTab unit={unit} cuid={cuid} puid={puid} />,
      },
      {
        id: "inspections",
        label: "Inspections & Media",
        icon: <i className="bx bx-camera"></i>,
        content: <UnitInspectionsTab unit={unit} />,
      },
    ];
  }, [unit, cuid]);

  const breadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Properties", href: `/properties` },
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
            { title: "Properties", href: `/properties` },
            { title: "Property", href: `/properties/${cuid}/${pid}` },
            { title: "Unit Details" },
          ]}
          headerBtn={
            <Button
              className="btn btn-default"
              label="Back"
              icon={<i className="bx bx-arrow-back"></i>}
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
  const profileStatus =
    activeLease?.status === "active" || unit.status === "occupied"
      ? "active"
      : "inactive";

  const isOccupied = activeLease?.status === "active";
  const occupancyLabel = isOccupied
    ? "Occupied"
    : (unit.status?.charAt(0).toUpperCase() ?? "") +
      (unit.status?.slice(1) ?? "");

  const tenantInfo = activeLease?.tenantId;
  const tenantName =
    tenantInfo && typeof tenantInfo === "object"
      ? [tenantInfo.personalInfo?.firstName, tenantInfo.personalInfo?.lastName]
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
    "Rent/mo": formatCurrency(rentAmount, rentCurrency),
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
    ...(tenantName ? { Tenant: tenantName } : {}),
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
              icon={<i className="bx bx-arrow-back"></i>}
              onClick={() => router.back()}
            />
          </div>
        }
      />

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
            icon: <i className="bx bx-buildings"></i>,
            onClick: () => router.push(`/properties/${cuid}/${pid}`),
          }}
          secondaryAction={{
            isVisible: true,
            label: "View Lease",
            icon: <i className="bx bx-file-blank"></i>,
            onClick: () => setActiveTab("lease"),
          }}
        />

        <div className="tenant-tabs">
          <TabContainer
            variant="profile"
            tabItems={tabItems}
            defaultTab={activeTab}
            onChange={setActiveTab}
            scrollOnChange={false}
            ariaLabel="Unit information tabs"
          />
        </div>
      </div>
    </div>
  );
};

export default withClientAccess(UnitDetailPage);
