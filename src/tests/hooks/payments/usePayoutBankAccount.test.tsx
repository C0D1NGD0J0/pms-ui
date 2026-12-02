import React from "react";
import { paymentService } from "@services/payment";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  PAYOUT_ACCOUNT_QUERY_KEYS,
  useResolvedAccountName,
} from "@hooks/usePayoutBankAccount";

jest.mock("@services/payment", () => ({
  paymentService: { resolvePayoutBankAccount: jest.fn() },
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

const mockResolve = paymentService.resolvePayoutBankAccount as jest.Mock;

const renderResolver = (bankCode: string, accountNumber: string) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(
    ({ bank, number }) => useResolvedAccountName("C1", bank, number),
    { wrapper, initialProps: { bank: bankCode, number: accountNumber } }
  );
};

describe("useResolvedAccountName", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockResolve.mockReset();
  });
  afterEach(() => jest.useRealTimers());

  it("does not check until a bank is chosen and 10 digits are entered", () => {
    renderResolver("058", "01234");
    act(() => jest.advanceTimersByTime(600));

    expect(mockResolve).not.toHaveBeenCalled();
  });

  it("checks once typing pauses and returns the account holder's name", async () => {
    mockResolve.mockResolvedValue({
      success: true,
      data: { accountName: "ADEBAYO TOLU" },
    });
    const { result } = renderResolver("058", "0123456789");

    act(() => jest.advanceTimersByTime(600));

    await waitFor(() =>
      expect(result.current.accountName).toBe("ADEBAYO TOLU")
    );
    expect(mockResolve).toHaveBeenCalledWith("C1", {
      bankCode: "058",
      accountNumber: "0123456789",
    });
  });

  it("drops the old name as soon as the bank changes, then checks again", async () => {
    mockResolve.mockResolvedValue({
      success: true,
      data: { accountName: "ADEBAYO TOLU" },
    });
    const { result, rerender } = renderResolver("058", "0123456789");
    act(() => jest.advanceTimersByTime(600));
    await waitFor(() =>
      expect(result.current.accountName).toBe("ADEBAYO TOLU")
    );

    rerender({ bank: "035A", number: "0123456789" });

    // The name shown must belong to exactly what is on screen
    expect(result.current.accountName).toBeNull();
    expect(result.current.isChecking).toBe(true);

    act(() => jest.advanceTimersByTime(600));
    await waitFor(() =>
      expect(mockResolve).toHaveBeenLastCalledWith("C1", {
        bankCode: "035A",
        accountNumber: "0123456789",
      })
    );
  });

  it("explains when the account cannot be verified", async () => {
    mockResolve.mockRejectedValue({
      response: { data: { message: "We couldn't verify this bank account." } },
    });
    const { result } = renderResolver("058", "0123456789");

    act(() => jest.advanceTimersByTime(600));

    await waitFor(() => expect(result.current.errorMessage).toBeTruthy());
    expect(result.current.accountName).toBeNull();
  });
});

describe("PAYOUT_ACCOUNT_QUERY_KEYS", () => {
  it("keeps a vendor's bank lookups apart from the landlord's", () => {
    expect(PAYOUT_ACCOUNT_QUERY_KEYS.banks("C1", "V1")).not.toEqual(
      PAYOUT_ACCOUNT_QUERY_KEYS.banks("C1")
    );
    expect(
      PAYOUT_ACCOUNT_QUERY_KEYS.resolve("C1", "058", "0123456789", "V1")
    ).not.toEqual(PAYOUT_ACCOUNT_QUERY_KEYS.resolve("C1", "058", "0123456789"));
  });
});
