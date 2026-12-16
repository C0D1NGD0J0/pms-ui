import React from "react";
import { authService } from "@services/auth";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useConfirmCardReturn } from "@hooks/useCardPayment";
import { renderHook, waitFor, act } from "@testing-library/react";
import { PaymentRecordStatus } from "@interfaces/payment.interface";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

const mockOpenNotification = jest.fn();
const mockHandleMutationError = jest.fn();

jest.mock("@services/payment", () => ({
  paymentService: { confirmCardCheckout: jest.fn() },
}));
jest.mock("@services/auth", () => ({
  authService: { getPaymentMethod: jest.fn() },
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: mockHandleMutationError }),
}));

const mockConfirm = paymentService.confirmCardCheckout as jest.Mock;
const mockGetMethod = authService.getPaymentMethod as jest.Mock;

const renderConfirm = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const view = renderHook(() => useConfirmCardReturn("C1"), { wrapper });
  return { ...view, queryClient };
};

describe("useConfirmCardReturn", () => {
  beforeEach(() => jest.clearAllMocks());

  it("confirms the reference and says the card is saved when it was", async () => {
    mockConfirm.mockResolvedValue({
      success: true,
      data: { status: PaymentRecordStatus.PAID },
    });
    const savedCard = {
      hasPaymentMethod: true,
      provider: "paystack",
      card: { hasCard: true, brand: "visa", last4: "4081" },
    };
    mockGetMethod.mockResolvedValue(savedCard);
    const { result, queryClient } = renderConfirm();

    act(() => result.current.confirmCardReturn("PYT1", "psk-abc"));

    await waitFor(() => expect(mockOpenNotification).toHaveBeenCalled());
    expect(mockConfirm).toHaveBeenCalledWith("C1", "PYT1", "psk-abc");
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "success",
      "Payment received",
      expect.stringContaining("card is saved for automatic payments")
    );
    expect(
      queryClient.getQueryData(PAYMENT_QUERY_KEYS.getTenantPaymentMethod("C1"))
    ).toEqual(savedCard);
  });

  it("does not promise automatic payments when no card was saved", async () => {
    mockConfirm.mockResolvedValue({
      success: true,
      data: { status: PaymentRecordStatus.PAID },
    });
    mockGetMethod.mockResolvedValue({
      hasPaymentMethod: false,
      provider: "paystack",
      card: { hasCard: false },
    });
    const { result } = renderConfirm();

    act(() => result.current.confirmCardReturn("PYT1", "psk-abc"));

    await waitFor(() => expect(mockOpenNotification).toHaveBeenCalled());
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "success",
      "Payment received",
      "Thank you — your payment has been recorded."
    );
  });

  it("keeps the cached card when the payment method lookup fails", async () => {
    mockConfirm.mockResolvedValue({
      success: true,
      data: { status: PaymentRecordStatus.PAID },
    });
    mockGetMethod.mockRejectedValue(new Error("network"));
    const { result, queryClient } = renderConfirm();
    const methodKey = PAYMENT_QUERY_KEYS.getTenantPaymentMethod("C1");
    const cachedCard = { hasPaymentMethod: true, card: { hasCard: true } };
    queryClient.setQueryData(methodKey, cachedCard);

    act(() => result.current.confirmCardReturn("PYT1", "psk-abc"));

    await waitFor(() => expect(mockOpenNotification).toHaveBeenCalled());
    expect(queryClient.getQueryData(methodKey)).toEqual(cachedCard);
    expect(queryClient.getQueryState(methodKey)?.isInvalidated).toBe(true);
  });

  it("shows a processing notice when the payment isn't settled yet", async () => {
    mockConfirm.mockResolvedValue({
      success: true,
      data: { status: PaymentRecordStatus.PENDING },
    });
    const { result } = renderConfirm();

    act(() => result.current.confirmCardReturn("PYT1", "psk-abc"));

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "info",
        "Payment processing",
        expect.any(String)
      )
    );
    expect(mockGetMethod).not.toHaveBeenCalled();
  });

  it("reports a failed confirmation through the error handler", async () => {
    const error = new Error("network");
    mockConfirm.mockRejectedValue(error);
    const { result } = renderConfirm();

    act(() => result.current.confirmCardReturn("PYT1", "psk-abc"));

    await waitFor(() =>
      expect(mockHandleMutationError).toHaveBeenCalledWith(
        error,
        expect.stringContaining("couldn't confirm your card payment")
      )
    );
  });
});
