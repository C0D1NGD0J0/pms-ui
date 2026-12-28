import React from "react";
import { IClient } from "@interfaces/client.interface";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { TenantFeaturesTab } from "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/TenantFeaturesTab";

type Access = "included" | "locked" | "hidden";
let mockAccess: Record<string, Access> = {};
const mockPromptUpgrade = jest.fn();
jest.mock("@hooks/useFeatureAccess", () => ({
  useFeatureAccess: (feature: string) => {
    const access = mockAccess[feature] ?? "included";
    return {
      included: access === "included",
      locked: access === "locked",
      visible: access !== "hidden",
      promptUpgrade: () => mockPromptUpgrade(feature),
    };
  },
}));
jest.mock("@hooks/useFacility", () => ({
  useUpdateFacilityClientSetting: () => ({
    mutateAsync: jest.fn(),
    isPending: false,
  }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@services/client");

const clientInfo = {
  cuid: "test-cuid",
  settings: { tenantFeatures: {}, facilityWallet: { enabled: true } },
} as unknown as IClient;

const UPGRADE_HINT = /unlockHint|upgrade to unlock/i;

const renderTab = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TenantFeaturesTab clientInfo={clientInfo} />
    </QueryClientProvider>
  );

const toggleFor = (name: string) =>
  document.querySelector(`[data-name="${name}"]`) as HTMLElement | null;

describe("TenantFeaturesTab — plan gating", () => {
  afterEach(() => {
    mockAccess = {};
    jest.clearAllMocks();
  });

  it("shows every toggle, enabled, when the plan includes the features", () => {
    renderTab();

    expect(screen.getByText("Inspections")).toBeInTheDocument();
    expect(toggleFor("facilityWallet.enabled")).not.toHaveClass("disabled");
    expect(toggleFor("tenantFeatures.inspections")).not.toHaveClass("disabled");
    expect(screen.queryByRole("button", { name: UPGRADE_HINT })).toBeNull();
  });

  it("hides toggles for missing features from non-admins", () => {
    mockAccess = { inspectionService: "hidden", facilityWallet: "hidden" };
    renderTab();

    expect(screen.queryByText("Inspections")).not.toBeInTheDocument();
    expect(toggleFor("facilityWallet.enabled")).toBeNull();
    expect(screen.getByText("Visitor Pass")).toBeInTheDocument();
  });

  it("locks toggles for missing features for admins and prompts an upgrade", () => {
    mockAccess = { inspectionService: "locked", facilityWallet: "locked" };
    renderTab();

    const inspections = toggleFor("tenantFeatures.inspections");
    expect(inspections).toHaveClass("disabled");
    expect(inspections).toHaveAttribute("aria-checked", "false");
    expect(toggleFor("facilityWallet.enabled")).toHaveClass("disabled");

    const hints = screen.getAllByRole("button", { name: UPGRADE_HINT });
    expect(hints).toHaveLength(2);
    fireEvent.click(hints[0]);
    expect(mockPromptUpgrade).toHaveBeenCalledWith("inspectionService");
  });
});
