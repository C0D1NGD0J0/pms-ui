"use client";

import { use } from "react";
import { useOwnedUnitPicker } from "@hooks/useFacility";

interface MyUnitLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

/** The owner's unit(s), as the property manager recorded them. Read-only. */
export function useMyUnitLogic({ params }: MyUnitLogicParams) {
  const { cuid } = use(params);
  const picker = useOwnedUnitPicker(cuid);

  return {
    unit: picker.selectedUnit,
    unitOptions: picker.unitOptions,
    selectedPuid: picker.selectedPuid,
    changeUnit: picker.setSelectedPuid,
    isLoading: picker.isLoading,
  };
}
