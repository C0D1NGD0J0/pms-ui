import { renderHook } from "@testing-library/react";
import { useFacilityAccess } from "@hooks/useFacilityAccess";

let mockHasWalletFeature = true;
jest.mock("@hooks/contexts/EntitlementsContext", () => ({
  useEntitlements: () => ({
    hasFeature: (feature: string) =>
      feature === "facilityWallet" && mockHasWalletFeature,
  }),
}));

let mockPermissions: Record<string, unknown> = {};
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => mockPermissions,
}));

const staffIn = (department: string, facilityWalletEnabled?: boolean) => ({
  isManagerOrAbove: false,
  inDepartment: (departments: string[]) => departments.includes(department),
  currentUser: { client: { facilityWalletEnabled } },
});

describe("useFacilityAccess", () => {
  beforeEach(() => {
    mockHasWalletFeature = true;
  });

  it("treats a missing PM switch as on", () => {
    mockPermissions = staffIn("accounting");
    expect(renderHook(() => useFacilityAccess()).result.current).toEqual({
      walletOn: true,
      isSwitchedOff: false,
      canCharge: true,
      canEditSettings: true,
    });
  });

  it("is off when the PM switched it off or the plan lacks it", () => {
    mockPermissions = staffIn("accounting", false);
    expect(renderHook(() => useFacilityAccess()).result.current.walletOn).toBe(
      false
    );

    mockPermissions = staffIn("accounting", true);
    mockHasWalletFeature = false;
    expect(renderHook(() => useFacilityAccess()).result.current.walletOn).toBe(
      false
    );
  });

  it("lets operations charge but not edit settings", () => {
    mockPermissions = staffIn("operations");
    const { result } = renderHook(() => useFacilityAccess());
    expect(result.current.canCharge).toBe(true);
    expect(result.current.canEditSettings).toBe(false);
  });

  it("keeps maintenance staff out", () => {
    mockPermissions = staffIn("maintenance");
    const { result } = renderHook(() => useFacilityAccess());
    expect(result.current.canCharge).toBe(false);
  });
});
