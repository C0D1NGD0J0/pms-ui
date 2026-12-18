import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import {
  FACILITY_SETTINGS_DEPARTMENTS,
  TAB_DEPARTMENT_ACCESS,
} from "@utils/permissions";

/**
 * Who sees and works the facility wallet. The wallet is on when the plan includes it and the
 * PM hasn't switched it off in account settings (missing means on). Charging units and entering
 * readings follows the facility tab's departments; editing a property's items is narrower.
 */
export function useFacilityAccess() {
  const { hasFeature } = useEntitlements();
  const permission = useUnifiedPermissions();
  const isSwitchedOff =
    permission.currentUser?.client?.facilityWalletEnabled === false;

  return {
    walletOn: hasFeature("facilityWallet") && !isSwitchedOff,
    isSwitchedOff,
    canCharge:
      permission.isManagerOrAbove ||
      permission.inDepartment(TAB_DEPARTMENT_ACCESS.facility),
    canEditSettings:
      permission.isManagerOrAbove ||
      permission.inDepartment(FACILITY_SETTINGS_DEPARTMENTS),
  };
}
