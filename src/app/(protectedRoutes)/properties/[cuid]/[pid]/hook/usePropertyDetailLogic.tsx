"use client";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { IUnit } from "@interfaces/unit.interface";
import { propertyService } from "@services/property";
import React, { useEffect, useState, use } from "react";
import { withClientAccess } from "@hooks/permissionHOCs";
import { useNotification } from "@hooks/useNotification";
import { usePendingMedia } from "@hooks/useOptimisticMedia";
import { useSearchParams, useRouter } from "next/navigation";
import { useQueryClient, useMutation } from "@tanstack/react-query";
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
  // Links such as the Facility page's open a tab directly with ?tab=
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(
    searchParams.get("tab") ?? "tenant"
  );
  const [isChangesModalOpen, setIsChangesModalOpen] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState<IUnit | null>(null);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [showAllUnits, setShowAllUnits] = useState(false);

  const { data, isLoading, isFetching, error } = usePropertyData(
    pid,
    BASE_INCLUDES
  );

  const queryClient = useQueryClient();
  const { message } = useNotification();
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);
  const [isRejectVerificationOpen, setIsRejectVerificationOpen] =
    useState(false);
  const [isGracePeriodOpen, setIsGracePeriodOpen] = useState(false);

  const refreshVerificationState = () => {
    queryClient.invalidateQueries({
      queryKey: PROPERTY_QUERY_KEYS.getPropertyByPid(cuid, pid),
    });
    // The lease form's property picker lists unverified properties as blocked
    queryClient.invalidateQueries({
      queryKey: ["/getLeaseableProperties", cuid],
    });
  };

  const verifyMutation = useMutation({
    mutationFn: (notes?: string) =>
      propertyService.verifyProperty(cuid, pid, notes),
    onSuccess: () => {
      message.success("Property verified. It can now be leased.");
      setIsVerifyOpen(false);
      refreshVerificationState();
    },
    onError: (error: any) => {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Could not verify this property"
      );
    },
  });

  const rejectVerificationMutation = useMutation({
    mutationFn: (reason: string) =>
      propertyService.rejectVerification(cuid, pid, reason),
    onSuccess: () => {
      message.success("Verification rejected.");
      setIsRejectVerificationOpen(false);
      refreshVerificationState();
    },
    onError: (error: any) => {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Could not reject this verification"
      );
    },
  });

  const gracePeriodMutation = useMutation({
    mutationFn: ({ expiresAt, notes }: { expiresAt: string; notes?: string }) =>
      propertyService.grantVerificationGracePeriod(cuid, pid, expiresAt, notes),
    onSuccess: () => {
      message.success("Grace period granted. The property can be leased.");
      setIsGracePeriodOpen(false);
      refreshVerificationState();
    },
    onError: (error: any) => {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Could not grant a grace period"
      );
    },
  });

  const handleVerifyProperty = () => setIsVerifyOpen(true);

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

  // Most recent past lease for vacant properties (API returns sorted by endDate DESC).
  // Multi-unit properties are "partially_occupied", so skip leases still running.
  const lastLease = React.useMemo(() => {
    if (data?.property?.occupancyStatus === "occupied") return null;
    const leases = data?.leaseHistory as
      | Array<Record<string, unknown>>
      | undefined;
    return leases?.find((lease) => lease.status !== "active") ?? null;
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
    handleVerifyProperty,
    verificationModals: {
      isVerifyOpen,
      closeVerify: () => setIsVerifyOpen(false),
      submitVerify: (notes?: string) => verifyMutation.mutate(notes),
      isVerifying: verifyMutation.isPending,
      isRejectOpen: isRejectVerificationOpen,
      openReject: () => setIsRejectVerificationOpen(true),
      closeReject: () => setIsRejectVerificationOpen(false),
      submitReject: (reason: string) =>
        rejectVerificationMutation.mutate(reason),
      isRejecting: rejectVerificationMutation.isPending,
      isGracePeriodOpen,
      openGracePeriod: () => setIsGracePeriodOpen(true),
      closeGracePeriod: () => setIsGracePeriodOpen(false),
      submitGracePeriod: (expiresAt: string, notes?: string) =>
        gracePeriodMutation.mutate({ expiresAt, notes }),
      isGranting: gracePeriodMutation.isPending,
    },
  };
}

export { withClientAccess };
