"use client";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useRouter } from "next/navigation";
import { IUnit } from "@interfaces/unit.interface";
import React, { useEffect, useState, use } from "react";
import { withClientAccess } from "@hooks/permissionHOCs";
import { usePendingMedia } from "@hooks/useOptimisticMedia";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { PROPERTY_QUERY_KEYS, propertyTypeRules } from "@utils/constants";

import { useGetPropertyUnits, usePropertyData } from "../../hooks";

// Base includes for the property detail page — sidebar and default tab
// need lease data. Tab-specific data (maintenance, payments, inspections)
// is fetched independently by each tab component to avoid full-page
// re-renders on tab switch.
const BASE_INCLUDES = ["leases"];

interface UsePropertyDetailLogicProps {
  params: Promise<{ cuid: string; pid: string }>;
}

export function usePropertyDetailLogic({
  params,
}: UsePropertyDetailLogicProps) {
  const { cuid, pid } = use(params);
  const router = useRouter();
  const permission = useUnifiedPermissions();
  const [activeTab, setActiveTab] = useState("tenant");
  const [isChangesModalOpen, setIsChangesModalOpen] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState<IUnit | null>(null);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [showAllUnits, setShowAllUnits] = useState(false);

  const { data, isLoading, isFetching, error } = usePropertyData(
    pid,
    BASE_INCLUDES
  );

  // Photos picked on the edit page that are still being saved
  const pendingImages = usePendingMedia(
    PROPERTY_QUERY_KEYS.getPropertyByPid(cuid, pid),
    "images"
  );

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
    { limit: 100, page: 1 },
    {
      enabled:
        !!data?.property?.cuid &&
        !!pid &&
        (isMultiUnit || data?.property?.occupancyStatus === "occupied"),
    }
  );

  // Default to "Lease History" tab when property is vacant but has past leases
  useEffect(() => {
    if (
      data?.property &&
      data.property.occupancyStatus !== "occupied" &&
      data.hasLeaseHistory &&
      activeTab === "tenant"
    ) {
      setActiveTab("leases");
    }
  }, [data?.property?.occupancyStatus, data?.hasLeaseHistory, activeTab]);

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

  // For single-unit occupied properties expose the unit's current lease
  const singleUnitLease = React.useMemo(() => {
    if (isMultiUnit || !savedUnits.length) return null;
    const lease = savedUnits[0]?.currentLease;
    return lease && typeof lease === "object" ? lease : null;
  }, [isMultiUnit, savedUnits]);

  // Most recent past lease for vacant properties (API returns sorted by endDate DESC)
  const lastLease = React.useMemo(() => {
    if (data?.property?.occupancyStatus === "occupied") return null;
    const leases = data?.leaseHistory as
      | Array<Record<string, unknown>>
      | undefined;
    return leases?.[0] ?? null;
  }, [data?.property?.occupancyStatus, data?.leaseHistory]);

  const hasPendingChanges =
    Object.keys(data?.property?.pendingChanges || []).length > 0;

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

  useTour(TourId.PROPERTY_DETAIL, { waitForSelector: ".page-header" });

  return {
    cuid,
    pid,
    data,
    pendingImages,
    router,
    permission,
    isLoading,
    isFetching,
    error,
    activeTab,
    setActiveTab,
    isChangesModalOpen,
    selectedUnit,
    isUnitModalOpen,
    showAllUnits,
    setShowAllUnits,
    isMultiUnit,
    units,
    isUnitsLoading,
    unitsError: unitsError as Error | null,
    isFetchingNextPage,
    savedUnits,
    singleUnitLease,
    lastLease,
    hasPendingChanges,
    handleViewChanges,
    closeChangesModal,
    handleModalSuccess,
    handleUnitClick,
    closeUnitModal,
  };
}

export { withClientAccess };
