"use client";

import { useState, use } from "react";
import { FACILITY_CHARGE_DEPARTMENTS } from "@utils/permissions";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  useSendFacilityReminder,
  usePropertyFacility,
  useClientFacility,
} from "@hooks/useFacility";

export type FacilityPageModal = "charge" | "readings" | null;

interface FacilityPageLogicParams {
  params: Promise<{ cuid: string }>;
}

export function useFacilityPageLogic({ params }: FacilityPageLogicParams) {
  const { cuid } = use(params);
  const permission = useUnifiedPermissions();
  // The PM can switch the wallet off in account settings; nothing loads while it's off
  const isSwitchedOff =
    permission.currentUser?.client?.facilityWalletEnabled === false;
  const { data: summary, isLoading } = useClientFacility(cuid, !isSwitchedOff);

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

  // Wallets reminded this visit, so a second click can't send a duplicate push
  const [remindedIds, setRemindedIds] = useState<string[]>([]);
  const { mutate: sendReminder, isPending: isReminding } =
    useSendFacilityReminder(cuid);
  const remind = (pid: string, accountId: string) =>
    sendReminder(
      { pid, accountId },
      { onSuccess: () => setRemindedIds((ids) => [...ids, accountId]) }
    );

  return {
    remindedIds,
    isReminding,
    remind,
    cuid,
    summary,
    isSwitchedOff,
    isLoading: !isSwitchedOff && isLoading,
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
