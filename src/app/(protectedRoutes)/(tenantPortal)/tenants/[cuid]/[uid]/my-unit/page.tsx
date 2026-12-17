"use client";

import { use } from "react";
import { useOwnedUnitPicker } from "@hooks/useFacility";
import { withTenantAccess } from "@hooks/permissionHOCs";

import { MyUnitView } from "./view";

interface MyUnitPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

/** The owner's unit(s), as the property manager recorded them. Read-only. */
function MyUnitPage({ params }: MyUnitPageProps) {
  const { cuid } = use(params);
  const picker = useOwnedUnitPicker(cuid);

  return (
    <MyUnitView
      unit={picker.selectedUnit}
      unitOptions={picker.unitOptions}
      selectedPuid={picker.selectedPuid}
      changeUnit={picker.selectUnit}
      isLoading={picker.isLoading}
    />
  );
}

// Linked from the owner sidebar only; tenants see their unit on the lease page
export default withTenantAccess(MyUnitPage, { allowOwner: true });
