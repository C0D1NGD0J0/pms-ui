import { renderHook } from "@testing-library/react";
import { useFeatureAccess } from "@hooks/useFeatureAccess";

let mockIncluded = false;
let mockLoading = false;
let mockIsAdmin = false;
const mockShowUpgradeModal = jest.fn();
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({
    hasFeature: () => mockIncluded,
    entitlementsLoading: mockLoading,
    showUpgradeModal: mockShowUpgradeModal,
  }),
}));
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({ isAdmin: mockIsAdmin }),
}));

describe("useFeatureAccess", () => {
  beforeEach(() => {
    mockIncluded = false;
    mockLoading = false;
    mockIsAdmin = false;
    mockShowUpgradeModal.mockClear();
  });

  it("shows and allows a feature the plan includes", () => {
    mockIncluded = true;
    const { result } = renderHook(() => useFeatureAccess("facilityWallet"));

    expect(result.current).toEqual(
      expect.objectContaining({ included: true, locked: false, visible: true })
    );
  });

  it("shows admins a locked entry point that opens the upgrade prompt", () => {
    mockIsAdmin = true;
    const { result } = renderHook(() => useFeatureAccess("facilityWallet"));

    expect(result.current).toEqual(
      expect.objectContaining({ included: false, locked: true, visible: true })
    );
    result.current.promptUpgrade();
    expect(mockShowUpgradeModal).toHaveBeenCalledWith(
      "Facility Management is not available on your current plan. Upgrade to unlock it.",
      "upgrade"
    );
  });

  it("hides the entry point from everyone else", () => {
    const { result } = renderHook(() => useFeatureAccess("facilityWallet"));

    expect(result.current.visible).toBe(false);
  });

  it("doesn't flash a lock while the plan is loading", () => {
    mockIsAdmin = true;
    mockLoading = true;
    const { result } = renderHook(() => useFeatureAccess("facilityWallet"));

    expect(result.current.locked).toBe(false);
  });
});
