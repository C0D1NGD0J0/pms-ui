import React from "react";
import { vendorService } from "@services/vendors";
import { renderHook, waitFor, act } from "@testing-library/react";
import { PAYOUT_ACCOUNT_QUERY_KEYS } from "@hooks/usePayoutBankAccount";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useVendorPayoutActions } from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/dashboard/hooks/useVendorPayoutActions";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@services/vendors", () => ({
  vendorService: {
    getPayoutAccount: jest.fn(),
    initiatePayoutOnboarding: jest.fn(),
    getPayoutOnboardingLink: jest.fn(),
    getPayoutDashboardLink: jest.fn(),
  },
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@hooks/useExternalLink", () => ({
  useExternalLink: () => ({ openExternal: jest.fn(), ExternalLinkModal: null }),
}));

const mockedVendorService = vendorService as jest.Mocked<typeof vendorService>;

const renderActions = (
  queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
) => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(
    () => useVendorPayoutActions({ cuid: "C1", vuid: "V1", uid: "U1" }),
    { wrapper }
  );
};

describe("useVendorPayoutActions — setting up payouts", () => {
  beforeEach(() => jest.clearAllMocks());

  it("sends vendors of a Nigerian client to the bank account form, not Stripe", async () => {
    mockedVendorService.getPayoutAccount.mockResolvedValue({
      success: true,
      data: { provider: "paystack", account: null },
    });
    const { result } = renderActions();

    act(() => result.current.initiateOnboarding());

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith("/vendors/C1/U1/account?tab=payout")
    );
    expect(mockedVendorService.initiatePayoutOnboarding).not.toHaveBeenCalled();
  });

  it("starts Stripe onboarding for other clients", async () => {
    mockedVendorService.getPayoutAccount.mockResolvedValue({
      success: true,
      data: { provider: "stripe", account: null },
    });
    mockedVendorService.initiatePayoutOnboarding.mockResolvedValue({});
    mockedVendorService.getPayoutOnboardingLink.mockResolvedValue({
      success: true,
      data: { url: "" },
    });
    const { result } = renderActions();

    act(() => result.current.initiateOnboarding());

    await waitFor(() =>
      expect(mockedVendorService.initiatePayoutOnboarding).toHaveBeenCalledWith(
        "C1",
        "V1"
      )
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("uses the cached payout setup instead of fetching it again", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });
    queryClient.setQueryData(PAYOUT_ACCOUNT_QUERY_KEYS.account("C1", "V1"), {
      success: true,
      data: { provider: "paystack", account: null },
    });
    const { result } = renderActions(queryClient);

    act(() => result.current.initiateOnboarding());

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith("/vendors/C1/U1/account?tab=payout")
    );
    expect(mockedVendorService.getPayoutAccount).not.toHaveBeenCalled();
  });
});
