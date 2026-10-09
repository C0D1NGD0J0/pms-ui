import React from "react";
import { paymentService } from "@services/payment";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { usePayment } from "@app/(protectedRoutes)/payments/[cuid]/hooks/usePayment";

jest.mock("@services/payment", () => ({
  paymentService: {
    getPaymentByUid: jest.fn(),
    cancelPayment: jest.fn(),
    refundPayment: jest.fn(),
  },
}));

const mockOpenNotification = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));

const mockedPaymentService = paymentService as jest.Mocked<
  typeof paymentService
>;

const CUID = "C1";
const PYTUID = "PYT1";

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return Wrapper;
};

const renderUsePayment = () =>
  renderHook(() => usePayment(CUID, PYTUID), { wrapper: createWrapper() });

const apiError = (code?: string, message = "Something went wrong") =>
  Object.assign(new Error(message), {
    response: { data: { success: false, message, ...(code && { code }) } },
  });

describe("usePayment", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedPaymentService.getPaymentByUid.mockResolvedValue({
      data: { pytuid: PYTUID },
    } as any);
    mockedPaymentService.cancelPayment.mockResolvedValue({
      success: true,
      data: {},
    } as any);
  });

  describe("cancelPayment", () => {
    it("passes the reason to the service and shows the voided notification", async () => {
      const { result } = renderUsePayment();

      await act(async () => {
        await result.current.cancelPayment("Entered twice");
      });

      expect(mockedPaymentService.cancelPayment).toHaveBeenCalledWith(
        CUID,
        PYTUID,
        "Entered twice"
      );
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "success",
        "Payment Voided",
        "The manual payment has been voided."
      );
    });

    it("shows the cancelled notification when no reason is given", async () => {
      const { result } = renderUsePayment();

      await act(async () => {
        await result.current.cancelPayment();
      });

      expect(mockedPaymentService.cancelPayment).toHaveBeenCalledWith(
        CUID,
        PYTUID,
        undefined
      );
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "success",
        "Payment Cancelled",
        "The payment has been cancelled successfully."
      );
    });
  });

  describe("refundPayment onError", () => {
    it("does not show an error notification when the vendor payout must be reversed", async () => {
      mockedPaymentService.refundPayment.mockRejectedValue(
        apiError("VENDOR_PAYOUT_REVERSAL_REQUIRED", "Confirm reversal")
      );
      const { result } = renderUsePayment();

      await act(async () => {
        await expect(
          result.current.refundPayment({ reason: "Duplicate" })
        ).rejects.toBeDefined();
      });

      await waitFor(() =>
        expect(mockedPaymentService.refundPayment).toHaveBeenCalled()
      );
      expect(mockOpenNotification).not.toHaveBeenCalledWith(
        "error",
        "Refund Failed",
        expect.anything()
      );
    });

    it("shows an error notification for other refund errors", async () => {
      mockedPaymentService.refundPayment.mockRejectedValue(
        apiError("SOME_OTHER_CODE", "Card network unavailable")
      );
      const { result } = renderUsePayment();

      await act(async () => {
        await expect(
          result.current.refundPayment({ reason: "Duplicate" })
        ).rejects.toBeDefined();
      });

      await waitFor(() =>
        expect(mockOpenNotification).toHaveBeenCalledWith(
          "error",
          "Refund Failed",
          expect.any(String)
        )
      );
    });
  });
});
