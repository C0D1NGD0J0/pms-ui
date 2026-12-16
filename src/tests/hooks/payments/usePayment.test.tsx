import React from "react";
import { paymentService } from "@services/payment";
import { EventTypes, events } from "@services/events";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { usePayment } from "@app/(protectedRoutes)/payments/[cuid]/hooks/usePayment";

jest.mock("@services/payment", () => ({
  paymentService: {
    getPaymentByUid: jest.fn(),
    cancelPayment: jest.fn(),
    refundPayment: jest.fn(),
    payVendor: jest.fn(),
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

  describe("payVendor", () => {
    it("says the transfer was sent when the bank still has to confirm it", async () => {
      mockedPaymentService.payVendor.mockResolvedValue({
        success: true,
        data: { status: "processing" },
        message:
          "Bank transfer sent to the vendor. It will show as paid once the bank confirms it.",
      });
      const { result } = renderUsePayment();

      await act(async () => {
        await result.current.payVendor("MR1");
      });

      expect(mockOpenNotification).toHaveBeenCalledWith(
        "success",
        "Transfer Sent",
        expect.stringContaining("once the bank confirms")
      );
    });

    it("says the vendor was paid for an immediate payout", async () => {
      mockedPaymentService.payVendor.mockResolvedValue({
        success: true,
        data: { status: "paid" },
      });
      const { result } = renderUsePayment();

      await act(async () => {
        await result.current.payVendor("MR1");
      });

      expect(mockOpenNotification).toHaveBeenCalledWith(
        "success",
        "Vendor Paid",
        expect.any(String)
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

  describe("generated invoice PDF", () => {
    it("refetches the payment when its invoice resource-event arrives", async () => {
      const { result } = renderUsePayment();
      await waitFor(() => expect(result.current.payment).not.toBeNull());
      mockedPaymentService.getPaymentByUid.mockResolvedValue({
        data: {
          pytuid: PYTUID,
          invoiceDocument: { url: "https://s3/inv.pdf" },
        },
      } as any);

      act(() => {
        events.publish(EventTypes.PAYMENT_UPDATED, {
          resource: "invoice",
          action: "document-attached",
          resourceUId: PYTUID,
        });
      });

      await waitFor(() =>
        expect(result.current.payment?.invoiceDocument?.url).toBe(
          "https://s3/inv.pdf"
        )
      );
    });

    it("ignores invoice events for other payments", async () => {
      const { result } = renderUsePayment();
      await waitFor(() => expect(result.current.payment).not.toBeNull());
      const callsBefore =
        mockedPaymentService.getPaymentByUid.mock.calls.length;

      act(() => {
        events.publish(EventTypes.PAYMENT_UPDATED, {
          resource: "invoice",
          action: "document-attached",
          resourceUId: "OTHER",
        });
      });

      expect(mockedPaymentService.getPaymentByUid.mock.calls.length).toBe(
        callsBefore
      );
    });
  });
});
