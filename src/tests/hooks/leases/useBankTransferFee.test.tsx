import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { subscriptionService } from "@services/subscription";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useBankTransferFee } from "@app/(protectedRoutes)/leases/[cuid]/hooks/useBankTransferFee";

jest.mock("@services/subscription", () => ({
  subscriptionService: { getSubscriptionPlans: jest.fn() },
}));

const mockGetPlans = subscriptionService.getSubscriptionPlans as jest.Mock;

const renderFee = (enabled = true) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useBankTransferFee(enabled), { wrapper });
};

describe("useBankTransferFee", () => {
  beforeEach(() => mockGetPlans.mockReset());

  it("reads the rate and cap from the API's plans", async () => {
    mockGetPlans.mockResolvedValue([
      { planName: "essential", achPercentRate: 1.5, achFeeCapCents: 1200 },
      { planName: "growth", achPercentRate: 1.5, achFeeCapCents: 1200 },
    ]);
    const { result } = renderFee();

    await waitFor(() =>
      expect(result.current).toEqual({ percentRate: 1.5, capCents: 1200 })
    );
  });

  it("treats a missing cap as uncapped", async () => {
    mockGetPlans.mockResolvedValue([
      { planName: "growth", achPercentRate: 1.5 },
    ]);
    const { result } = renderFee();

    await waitFor(() =>
      expect(result.current).toEqual({ percentRate: 1.5, capCents: null })
    );
  });

  it("is null until the plans load, and when they carry no fee", async () => {
    mockGetPlans.mockResolvedValue([{ planName: "growth" }]);
    const { result } = renderFee();

    expect(result.current).toBeNull();
    await waitFor(() => expect(mockGetPlans).toHaveBeenCalled());
    expect(result.current).toBeNull();
  });

  it("doesn't fetch while the lease isn't auto-debit", () => {
    renderFee(false);

    expect(mockGetPlans).not.toHaveBeenCalled();
  });
});
