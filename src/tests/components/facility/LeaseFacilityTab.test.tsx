import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import type { FacilityLeaseAccount } from "@interfaces/facility.interface";
import { FacilityTab } from "@app/(protectedRoutes)/leases/[cuid]/components/FacilityTab";

const mockSettle = jest.fn();
let mockAccount: Partial<FacilityLeaseAccount> | null = null;
jest.mock("@hooks/useFacility", () => ({
  useLeaseFacilityAccount: () => ({ data: mockAccount, isLoading: false }),
  useOwnerFacilityAccount: () => ({ data: undefined, isLoading: false }),
  useSettleFacilityWallet: () => ({ mutate: mockSettle, isPending: false }),
  useAdjustFacilityBalance: () => ({ mutate: jest.fn(), isPending: false }),
}));

const mockConfirm = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    confirm: mockConfirm,
    openNotification: jest.fn(),
  }),
}));

const walletAccount = (
  overrides: Partial<FacilityLeaseAccount> = {}
): Partial<FacilityLeaseAccount> => ({
  luid: "LUID1",
  enabled: true,
  currency: "NGN",
  balanceInCents: 1500000,
  topUpPerPeriodInCents: 5000000,
  lowBalanceThresholdInCents: 1000000,
  billingFrequency: "quarterly",
  status: "healthy",
  items: [],
  entries: [],
  settledAt: null,
  ...overrides,
});

const renderTab = (props: { canManage: boolean; hasEnded: boolean }) =>
  render(<FacilityTab cuid="CUID1" wallet={{ luid: "LUID1" }} {...props} />);

const settleButton = () => screen.queryByText("Settle at move-out");

describe("Lease FacilityTab — settling at move-out", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAccount = walletAccount();
  });

  it("offers settling only to managers, once the lease has ended", () => {
    const { unmount } = renderTab({ canManage: true, hasEnded: false });
    expect(settleButton()).not.toBeInTheDocument();
    unmount();

    renderTab({ canManage: false, hasEnded: true });
    expect(settleButton()).not.toBeInTheDocument();
  });

  it("asks first, then settles in the wallet's currency", () => {
    renderTab({ canManage: true, hasEnded: true });

    fireEvent.click(settleButton()!);
    expect(mockSettle).not.toHaveBeenCalled();
    expect(mockConfirm).toHaveBeenCalledWith(
      expect.objectContaining({ confirmText: "Settle at move-out" })
    );

    mockConfirm.mock.calls[0][0].onConfirm();
    expect(mockSettle).toHaveBeenCalledWith("NGN");
  });

  it("does not offer settling a wallet that is already settled", () => {
    mockAccount = walletAccount({ settledAt: "2026-12-01T00:00:00.000Z" });

    renderTab({ canManage: true, hasEnded: true });

    expect(settleButton()).not.toBeInTheDocument();
  });

  it("explains when the lease has no wallet", () => {
    mockAccount = walletAccount({ enabled: false });

    renderTab({ canManage: true, hasEnded: true });

    expect(
      screen.getByText("Service charge wallet is off")
    ).toBeInTheDocument();
    expect(settleButton()).not.toBeInTheDocument();
  });
});
