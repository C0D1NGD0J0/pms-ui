import React from "react";
import { leaseService } from "@services/lease";
import { renderHook, act } from "@testing-library/react";
import { PAYMENT_QUERY_KEYS, LEASE_QUERY_KEYS } from "@utils/constants";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  useManualActivationMutation,
  useRenewalDecisionMutation,
} from "@app/(protectedRoutes)/leases/[cuid]/[luid]/hook/useLeaseRequestMutations";

const mockPush = jest.fn();
const mockOpenNotification = jest.fn();
const mockHandleMutationError = jest.fn();

jest.mock("@services/lease");
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: mockHandleMutationError }),
}));

const mockLeaseService = leaseService as jest.Mocked<typeof leaseService>;

const setup = <T,>(useHook: () => T) => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(useHook, { wrapper: Wrapper });
  const invalidatedKeys = () =>
    invalidateSpy.mock.calls.map(([filters]) => filters?.queryKey);
  return { result, invalidatedKeys };
};

const leaseKeys = [
  LEASE_QUERY_KEYS.getLeaseByLuid("cuid-1", "luid-1"),
  ["/getFilteredLeases", "cuid-1"],
  ["/getLeaseStats", "cuid-1"],
];

describe("useManualActivationMutation", () => {
  beforeEach(() => jest.clearAllMocks());

  const payload = {
    signedDocument: new File(["%PDF"], "signed.pdf"),
    signedDate: "2025-12-10",
  };

  it("refreshes the lease, lease lists and payments, then closes", async () => {
    mockLeaseService.manuallyActivateLease.mockResolvedValue({
      success: true,
    } as never);
    const onSuccess = jest.fn();
    const { result, invalidatedKeys } = setup(() =>
      useManualActivationMutation({ cuid: "cuid-1", luid: "luid-1", onSuccess })
    );

    await act(() => result.current.mutateAsync(payload));

    expect(mockLeaseService.manuallyActivateLease).toHaveBeenCalledWith(
      "cuid-1",
      "luid-1",
      payload
    );
    expect(invalidatedKeys()).toEqual(
      expect.arrayContaining([
        ...leaseKeys,
        LEASE_QUERY_KEYS.getLeasePayments("cuid-1", "luid-1"),
        PAYMENT_QUERY_KEYS.getPayments("cuid-1"),
      ])
    );
    expect(onSuccess).toHaveBeenCalled();
  });

  it("does not close when activation fails", async () => {
    mockLeaseService.manuallyActivateLease.mockRejectedValue(new Error("422"));
    const onSuccess = jest.fn();
    const { result } = setup(() =>
      useManualActivationMutation({ cuid: "cuid-1", luid: "luid-1", onSuccess })
    );

    await act(async () => {
      await expect(result.current.mutateAsync(payload)).rejects.toThrow();
    });

    expect(onSuccess).not.toHaveBeenCalled();
    expect(mockHandleMutationError).toHaveBeenCalled();
  });
});

describe("useRenewalDecisionMutation", () => {
  beforeEach(() => jest.clearAllMocks());

  it("refreshes lease and pending renewal queries and opens the draft on approval", async () => {
    mockLeaseService.decideRenewalRequest.mockResolvedValue({
      success: true,
      data: { lease: {}, renewalLuid: "renewal-9" },
    } as never);
    const { result, invalidatedKeys } = setup(() =>
      useRenewalDecisionMutation({ cuid: "cuid-1", luid: "luid-1" })
    );

    await act(() => result.current.mutateAsync({ approved: true }));

    expect(invalidatedKeys()).toEqual(
      expect.arrayContaining([
        ...leaseKeys,
        LEASE_QUERY_KEYS.getPendingRenewalRequests("cuid-1"),
      ])
    );
    expect(mockPush).toHaveBeenCalledWith("/leases/cuid-1/renewal-9");
  });

  it("stays on the lease after a rejection", async () => {
    mockLeaseService.decideRenewalRequest.mockResolvedValue({
      success: true,
      data: { lease: {}, renewalLuid: null },
    } as never);
    const { result } = setup(() =>
      useRenewalDecisionMutation({ cuid: "cuid-1", luid: "luid-1" })
    );

    await act(() =>
      result.current.mutateAsync({
        approved: false,
        rejectionReason: "Unit is being renovated",
      })
    );

    expect(mockPush).not.toHaveBeenCalled();
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "success",
      "Renewal Request Rejected",
      expect.any(String)
    );
  });
});
