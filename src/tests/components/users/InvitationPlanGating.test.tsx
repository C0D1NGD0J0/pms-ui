import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { OwnerDetailsTab } from "@app/(protectedRoutes)/users/[cuid]/add-users/components/tabs/OwnerDetailsTab";
import { RoleSelectionTab } from "@app/(protectedRoutes)/users/[cuid]/add-users/components/tabs/RoleSelectionTab";

type Access = { included: boolean; locked: boolean; visible: boolean };
const INCLUDED: Access = { included: true, locked: false, visible: true };
const LOCKED: Access = { included: false, locked: true, visible: true };
const HIDDEN: Access = { included: false, locked: false, visible: false };

const mockPromptUpgrade = jest.fn();
let mockAccess: Record<string, Access> = {};
jest.mock("@hooks/useFeatureAccess", () => ({
  useFeatureAccess: (feature: string) => ({
    ...(mockAccess[feature] ?? {
      included: true,
      locked: false,
      visible: true,
    }),
    promptUpgrade: () => mockPromptUpgrade(feature),
  }),
}));

let mockWalletOn = true;
jest.mock("@hooks/useFacilityAccess", () => ({
  useFacilityAccess: () => ({ walletOn: mockWalletOn }),
}));

const makeForm = (values: Record<string, unknown> = {}) =>
  ({
    values: { status: "draft", ...values },
    errors: {},
    setFieldValue: jest.fn(),
  }) as any;

const renderRoles = (onRoleSelect = jest.fn()) => {
  render(
    <RoleSelectionTab
      formData={makeForm()}
      selectedRole={null}
      selectedDepartment=""
      onRoleSelect={onRoleSelect}
      onDepartmentSelect={jest.fn()}
    />
  );
  return onRoleSelect;
};

const roleTile = (role: string) =>
  document.querySelector(`[data-role="${role}"]`) as HTMLElement | null;

afterEach(() => {
  mockAccess = {};
  mockWalletOn = true;
  jest.clearAllMocks();
});

describe("RoleSelectionTab — plan gating", () => {
  it("offers the owner and vendor roles when the plan includes them", () => {
    const onRoleSelect = renderRoles();

    fireEvent.click(roleTile("vendor")!);
    fireEvent.click(roleTile("owner")!);

    expect(onRoleSelect).toHaveBeenCalledWith("vendor");
    expect(onRoleSelect).toHaveBeenCalledWith("owner");
    expect(mockPromptUpgrade).not.toHaveBeenCalled();
  });

  it("hides the owner and vendor roles from non-admins without them", () => {
    mockAccess = { vendorManagement: HIDDEN, facilityWallet: HIDDEN };
    mockWalletOn = false;
    renderRoles();

    expect(roleTile("vendor")).toBeNull();
    expect(roleTile("owner")).toBeNull();
    expect(roleTile("tenant")).not.toBeNull();
  });

  it("shows admins locked roles that open the upgrade prompt", () => {
    mockAccess = { vendorManagement: LOCKED, facilityWallet: LOCKED };
    mockWalletOn = false;
    const onRoleSelect = renderRoles();

    expect(roleTile("vendor")?.querySelector(".bx-lock-alt")).not.toBeNull();
    fireEvent.click(roleTile("vendor")!);
    fireEvent.click(roleTile("owner")!);

    expect(onRoleSelect).not.toHaveBeenCalled();
    expect(mockPromptUpgrade).toHaveBeenCalledWith("vendorManagement");
    expect(mockPromptUpgrade).toHaveBeenCalledWith("facilityWallet");
  });
});

describe("OwnerDetailsTab — facility billing gating", () => {
  const renderOwner = () =>
    render(
      <OwnerDetailsTab
        cuid="cuid-1"
        formData={makeForm({ ownerInfo: { propertyId: "", unitId: "" } })}
        propertyOptions={[]}
        unitOptions={[]}
        isLoadingProperties={false}
        isLoadingUnits={false}
        onFieldChange={jest.fn()}
      />
    );
  const billingCheckbox = () =>
    document.getElementById("enableFacilityBilling") as HTMLInputElement | null;

  it("offers billing when the facility wallet is on", () => {
    mockAccess = { facilityWallet: INCLUDED };
    renderOwner();

    expect(billingCheckbox()).not.toBeDisabled();
  });

  it("hides billing from non-admins without the wallet", () => {
    mockAccess = { facilityWallet: HIDDEN };
    mockWalletOn = false;
    renderOwner();

    expect(billingCheckbox()).toBeNull();
  });

  it("shows admins a disabled billing option with an upgrade hint", () => {
    mockAccess = { facilityWallet: LOCKED };
    mockWalletOn = false;
    renderOwner();

    expect(billingCheckbox()).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /unlockHint|unlock/i }));
    expect(mockPromptUpgrade).toHaveBeenCalledWith("facilityWallet");
  });
});
