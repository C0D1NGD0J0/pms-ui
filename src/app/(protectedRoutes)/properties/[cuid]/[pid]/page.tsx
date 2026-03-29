"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loading } from "@components/Loading";
import { formatCurrency } from "@utils/index";
import { IUnit } from "@interfaces/unit.interface";
import { TabItem } from "@components/Tab/interface";
import { propertyTypeRules } from "@utils/constants";
import { Button } from "@src/components/FormElements";
import { PageHeader } from "@components/PageElements";
import React, { useEffect, useState, use } from "react";
import { ImageGallery } from "@components/ImageGallery";
import { withClientAccess } from "@hooks/permissionHOCs";
import { TabContainer } from "@components/Tab/components";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  PropertyChangesModal,
  UnitDetailsModal,
  PropertyManager,
  PropertyMetrics,
  PropertySidebar,
  AllUnitsModal,
  UnitsList,
} from "@components/Property";

import { useGetPropertyUnits, usePropertyData } from "../hooks";
import {
  MaintenanceLogTab,
  PaymentHistoryTab,
  ActiveLeasesTab,
  ActiveLeaseTab,
  DocumentsTab,
} from "./components";

interface PropertyShowProps {
  params: Promise<{ cuid: string; pid: string }>;
}

const getIncludeParamsForTab = (tabId: string): string[] => {
  switch (tabId) {
    case "payments":
      return ["payments"];
    case "maintenance":
      return ["maintenance"];
    case "documents":
    case "tenant":
    default:
      return []; // Basic data already loaded
  }
};

function PropertyShow({ params }: PropertyShowProps) {
  const permission = useUnifiedPermissions();
  const [activeTab, setActiveTab] = useState("tenant");
  const [isChangesModalOpen, setIsChangesModalOpen] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState<IUnit | null>(null);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [showAllUnits, setShowAllUnits] = useState(false);
  const { cuid, pid } = use(params);
  const router = useRouter();
  const includeParams = React.useMemo(
    () => getIncludeParamsForTab(activeTab),
    [activeTab]
  );
  const { data, isLoading, error } = usePropertyData(pid, includeParams);

  const isMultiUnit = data?.property?.propertyType
    ? (propertyTypeRules[data.property.propertyType]?.isMultiUnit ?? false)
    : false;

  const {
    data: units,
    isLoading: isUnitsLoading,
    error: unitsError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGetPropertyUnits(
    data?.property?.cuid ?? "",
    pid,
    {
      limit: 100,
      page: 1,
    },
    {
      enabled: isMultiUnit && !!data?.property?.cuid && !!pid,
    }
  );

  // When the "View All" modal is open, keep fetching until all pages are loaded
  useEffect(() => {
    if (showAllUnits && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [showAllUnits, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const savedUnits: IUnit[] = React.useMemo(() => {
    if (!units) return [];
    if ("pages" in units && Array.isArray(units.pages)) {
      return units.pages.flatMap((page: any) => page?.items || []) || [];
    } else if ("items" in units && Array.isArray(units.items)) {
      return units.items;
    }
    return [];
  }, [units]);
  // useEffect(() => {
  //   const showChanges = searchParams.get("showChanges");
  //   if (
  //     showChanges === "true" &&
  //     data?.property?.pendingChangesPreview &&
  //     !isChangesModalOpen
  //   ) {
  //     setIsChangesModalOpen(true);

  //     const newUrl = new URL(window.location.href);
  //     newUrl.searchParams.delete("showChanges");
  //     router.replace(newUrl.pathname, { scroll: false });
  //   }
  // }, [searchParams, data?.property?.pendingChangesPreview, isChangesModalOpen]);

  const handleViewChanges = () => {
    setIsChangesModalOpen(true);
  };

  const closeChangesModal = () => {
    setIsChangesModalOpen(false);
  };

  const handleModalSuccess = () => {
    closeChangesModal();
  };

  const handleUnitClick = (unit: IUnit) => {
    setSelectedUnit(unit);
    setIsUnitModalOpen(true);
  };

  const closeUnitModal = () => {
    setIsUnitModalOpen(false);
    setSelectedUnit(null);
  };

  if (isLoading) {
    return <Loading description="Fetching property details" />;
  }

  if (error || !data?.property) {
    return (
      <div className="page property-show">
        <div className="error-message">
          <h2>Error Loading Property</h2>
          <p>Unable to load property data. Please try again.</p>
        </div>
      </div>
    );
  }

  const tabItems: TabItem[] = [
    {
      id: "tenant",
      label: "Property Info",
      icon: <i className="bx bx-info-circle"></i>,
      content: (
        <ActiveLeaseTab
          tenant={null}
          unitsInfo={{
            totalUnits: data.unitInfo.totalUnits,
            occupied: data?.unitInfo.unitStats.occupied,
            maxAllowedUnits: data?.unitInfo?.maxAllowedUnits,
          }}
          property={data?.property}
          isMultiUnit={isMultiUnit}
        />
      ),
    },
    // Show Active Lease(s) tab for all properties
    {
      id: "tenants",
      label: isMultiUnit ? "Active Leases" : "Active Lease",
      icon: <i className="bx bx-file"></i>,
      content: isMultiUnit ? (
        <ActiveLeasesTab
          units={savedUnits}
          isLoading={isUnitsLoading}
          cuid={cuid}
        />
      ) : (
        <ActiveLeaseTab
          tenant={null}
          unitsInfo={{
            totalUnits: data.unitInfo.totalUnits,
            occupied: data?.unitInfo.unitStats.occupied,
            maxAllowedUnits: data?.unitInfo?.maxAllowedUnits,
          }}
          property={data?.property}
          isMultiUnit={isMultiUnit}
        />
      ),
    },
    {
      id: "maintenance",
      label: "Maintenance Log",
      icon: <i className="bx bx-wrench"></i>,
      content: <MaintenanceLogTab />,
    },
    {
      id: "payments",
      label: "Payment History",
      icon: <i className="bx bx-credit-card"></i>,
      content: (
        <PaymentHistoryTab
          payments={data?.paymentHistory}
          isLoading={isLoading}
        />
      ),
    },
    {
      id: "documents",
      label: "Documents",
      icon: <i className="bx bx-file"></i>,
      content: (
        <DocumentsTab propertyDocuments={data.property.documents || []} />
      ),
    },
  ];

  const hasPendingChanges =
    Object.keys(data.property?.pendingChanges || []).length > 0;

  return (
    <div className="page property-show">
      <PageHeader
        title={data?.property?.name}
        subtitle={`Property ID: #${data?.property?.pid} | ${
          data?.property?.address?.fullAddress || "No address"
        }`}
        headerBtn={
          <div className="flex-row">
            <Button
              label="Back"
              className="btn-md btn-outline"
              icon={<i className="bx bx-arrow-back"></i>}
              onClick={() => {
                router.back();
              }}
            />
            {(hasPendingChanges && permission.isManagerOrAbove) ||
            permission.isStaffOrAbove ? (
              <Link
                href={{
                  pathname: `/properties/${data?.property?.cuid}/${data?.property?.pid}/edit`,
                  query: { activeTab: "basic" },
                }}
                className="btn btn-outline"
              >
                <i className="bx bx-edit btn-icon"></i>
                <strong>Edit Property</strong>
              </Link>
            ) : hasPendingChanges ? (
              <Button
                label="Pending Review..."
                disabled
                className="btn-md btn-outline-danger"
                icon={<i className="bx bx-edit"></i>}
              />
            ) : null}
            {data?.unitInfo?.canAddUnit && permission.isStaffOrAbove && (
              <Link
                href={{
                  pathname: `/properties/${data?.property?.cuid}/${data?.property?.pid}/edit`,
                  query: { activeTab: "units" },
                }}
                className="btn btn-primary"
              >
                <i className="bx bx-edit btn-plus"></i>
                <strong>Add Unit</strong>
              </Link>
            )}
          </div>
        }
      />

      {data?.property?.pendingChangesPreview && (
        <div className="alert-info">
          <p>
            Property has pending changes from{" "}
            {data.property?.pendingChanges?.displayName || "Unknown User"}
          </p>
          <button onClick={handleViewChanges} className="btn btn-sm">
            View Changes
          </button>
        </div>
      )}

      <div className="property-layout">
        <div className="property-main-content">
          {data.metrics && (
            <PropertyMetrics
              metrics={[
                {
                  value: formatCurrency(data.metrics.monthlyRent, data.property?.fees?.currency || "USD"),
                  label: "Monthly Rent",
                },
                {
                  value: formatCurrency(
                    data.metrics.annualRevenue,
                    data.property?.fees?.currency || "USD"
                  ),
                  label: "Annual Revenue",
                },
                {
                  value: `${data.metrics.occupancyRate}%`,
                  label: "Occupancy Rate",
                },
                {
                  value: formatCurrency(
                    data.metrics.monthlyNetIncome,
                    data.property?.fees?.currency || "USD"
                  ),
                  label: "Monthly Net Income",
                },
              ]}
            />
          )}

          <TabContainer
            variant="profile"
            tabItems={tabItems}
            defaultTab={activeTab}
            onChange={setActiveTab}
            scrollOnChange={false}
            ariaLabel="Property management tabs"
          />
          <PanelsWrapper>
            <Panel>
              <PanelHeader header={{ title: "Property Notes" }} />
              <PanelContent>
                <div
                  style={{
                    padding: "2rem",
                    textAlign: "center",
                    color: "var(--text-muted)",
                  }}
                >
                  <i
                    className="bx bx-note"
                    style={{
                      fontSize: "3rem",
                      marginBottom: "1rem",
                      display: "block",
                    }}
                  ></i>
                  <p>No property notes yet.</p>
                  <p style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}>
                    Add notes to document incidents, observations, maintenance
                    events, or tenant interactions for this property.
                  </p>
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>

        <PropertySidebar>
          <ImageGallery
            images={data.property.images}
            title="Property Gallery"
          />
          {(data.unitInfo?.currentUnits ?? 0) > 0 && isMultiUnit && (
            <UnitsList
              units={savedUnits}
              errors={unitsError}
              isLoading={isUnitsLoading}
              unitsStats={data?.unitInfo}
              onUnitClick={handleUnitClick}
              onViewAll={() => setShowAllUnits(true)}
            />
          )}
          {data.property.manager && (
            <PropertyManager
              manager={{
                name: data.property.manager.fullName,
                title: "Property Manager",
                avatar: data.property.manager.fullName
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2),
                contact: {
                  phone: data.property.manager.phoneNumber || "N/A",
                  email: data.property.manager.email,
                },
                stats: [],
              }}
            />
          )}
        </PropertySidebar>
      </div>

      {(data?.property as any)?.pendingChangesPreview && (
        <PropertyChangesModal
          visible={isChangesModalOpen}
          property={data.property}
          permission={permission}
          pendingChanges={(data.property as any).pendingChangesPreview}
          requesterName={
            (data.property as any).approvalDetails?.requestedBy?.name ||
            "Unknown User"
          }
          onSuccess={handleModalSuccess}
          onCancel={closeChangesModal}
        />
      )}

      <UnitDetailsModal
        unit={selectedUnit}
        visible={isUnitModalOpen}
        onClose={closeUnitModal}
        pid={pid}
      />

      <AllUnitsModal
        isOpen={showAllUnits}
        onClose={() => setShowAllUnits(false)}
        units={savedUnits}
        isLoading={isUnitsLoading || isFetchingNextPage}
        unitsStats={data?.unitInfo}
        onUnitClick={handleUnitClick}
      />
    </div>
  );
}

export default withClientAccess(PropertyShow);
