"use client";
import { useRouter } from "next/navigation";
import { IUnit } from "@interfaces/unit.interface";
import { propertyTypeRules } from "@utils/constants";
import React, { useEffect, useState, use } from "react";
import { withClientAccess } from "@hooks/permissionHOCs";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";

import { useGetPropertyUnits, usePropertyData } from "../../hooks";

const getIncludeParamsForTab = (tabId: string): string[] => {
  switch (tabId) {
    case "payments":
      return ["payments"];
    case "maintenance":
      return ["maintenance"];
    case "leases":
      return ["leases"];
    case "inspections":
      return ["inspections"];
    case "documents":
    case "tenant":
    default:
      return [];
  }
};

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

  const includeParams = React.useMemo(
    () => getIncludeParamsForTab(activeTab),
    [activeTab]
  );
  const { data, isLoading, isFetching, error } = usePropertyData(
    pid,
    includeParams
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

  return {
    cuid,
    pid,
    data,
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
    hasPendingChanges,
    handleViewChanges,
    closeChangesModal,
    handleModalSuccess,
    handleUnitClick,
    closeUnitModal,
  };
}

export { withClientAccess };
