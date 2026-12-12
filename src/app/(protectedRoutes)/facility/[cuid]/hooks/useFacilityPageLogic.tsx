"use client";

import { useState, use } from "react";
import { FACILITY_CHARGE_DEPARTMENTS } from "@utils/permissions";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { usePropertyFacility, useClientFacility } from "@hooks/useFacility";

export type FacilityPageModal = "charge" | "readings" | null;

interface FacilityPageLogicParams {
  params: Promise<{ cuid: string }>;
  enabled: boolean;
}

export function useFacilityPageLogic({
  params,
  enabled,
}: FacilityPageLogicParams) {
  const { cuid } = use(params);
  const permission = useUnifiedPermissions();
  const { data: summary, isLoading } = useClientFacility(cuid, enabled);

  // The charge and readings windows need one property's facilities and units
  const [selectedPid, setSelectedPid] = useState("");
  const [openModal, setOpenModal] = useState<FacilityPageModal>(null);
  const { data: selectedProperty } = usePropertyFacility(
    cuid,
    selectedPid,
    !!selectedPid
  );

  const openForProperty = (pid: string, modal: FacilityPageModal) => {
    setSelectedPid(pid);
    setOpenModal(modal);
  };

  return {
    cuid,
    summary,
    isLoading,
    selectedPid,
    selectedProperty,
    // Stays closed until the picked property's facilities have loaded
    openModal: selectedProperty ? openModal : null,
    openForProperty,
    closeModal: () => setOpenModal(null),
    canCharge:
      permission.isManagerOrAbove ||
      permission.inDepartment(FACILITY_CHARGE_DEPARTMENTS),
  };
}
