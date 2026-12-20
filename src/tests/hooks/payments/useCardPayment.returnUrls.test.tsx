import React from "react";
import { paymentService } from "@services/payment";
import { useCardPayment } from "@hooks/useCardPayment";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

jest.mock("@services/payment", () => ({
  paymentService: { createCardPaymentSession: jest.fn() },
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));

const mockCreateSession = paymentService.createCardPaymentSession as jest.Mock;

const renderCardPayment = (opts?: Parameters<typeof useCardPayment>[2]) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCardPayment("C1", "U1", opts), { wrapper });
};

describe("useCardPayment return URLs", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // No checkout URL, so the hook doesn't navigate away during the test
    mockCreateSession.mockResolvedValue({ data: {} });
  });

  it("sends a cancelled checkout to the payment page, which says nothing was charged", async () => {
    const { result } = renderCardPayment();

    act(() => result.current.handlePayWithCard("PYT1"));

    await waitFor(() => expect(mockCreateSession).toHaveBeenCalled());
    const [, , successUrl, cancelUrl] = mockCreateSession.mock.calls[0];
    expect(successUrl).toBe(
      `${window.location.origin}/tenants/C1/U1/payments/PYT1?payment_success=true`
    );
    expect(cancelUrl).toBe(
      `${window.location.origin}/tenants/C1/U1/payments/PYT1?payment_cancelled=true`
    );
  });

  it("uses the caller's cancel URL when given one", async () => {
    const { result } = renderCardPayment({
      cardCancelUrl: () =>
        "/tenants/C1/U1/service-requests/MR1?payment_cancelled=true",
    });

    act(() => result.current.handlePayWithCard("PYT1"));

    await waitFor(() => expect(mockCreateSession).toHaveBeenCalled());
    expect(mockCreateSession.mock.calls[0][3]).toBe(
      "/tenants/C1/U1/service-requests/MR1?payment_cancelled=true"
    );
  });
});
