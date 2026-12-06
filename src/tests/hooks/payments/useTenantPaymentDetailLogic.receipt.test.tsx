import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { PaymentRecordStatus } from "@interfaces/payment.interface";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useTenantPaymentDetailLogic } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/[pytuid]/hook/useTenantPaymentDetailLogic";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
jest.mock("@hooks/useTour", () => ({ useTour: jest.fn() }));
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ user: { client: {} } }),
}));
jest.mock("@hooks/useExternalLink", () => ({
  useExternalLink: () => ({ openExternal: jest.fn(), ExternalLinkModal: null }),
}));
const mockOpenNotification = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));

// Capture the PAYMENT_UPDATED handler so tests can play the worker's signal
let paymentUpdatedHandler: (event: unknown) => void = () => undefined;
jest.mock("@hooks/event/useEvent", () => ({
  useEvent: (_event: string, handler: (event: unknown) => void) => {
    paymentUpdatedHandler = handler;
  },
}));

jest.mock("@hooks/useCardPayment", () => ({
  CARD_RETURN_PARAMS: [],
  useConfirmCardReturn: () => ({ confirmCardReturn: jest.fn() }),
  useCardPayment: () => ({
    isRedirecting: false,
    isPaying: false,
    handleConfirmPay: jest.fn(),
    handlePayWithCard: jest.fn(),
    setConfirmPayment: jest.fn(),
  }),
}));
jest.mock(
  "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/hooks/useTenantPaymentMethod",
  () => ({
    useTenantPaymentMethod: () => ({ paymentMethod: null, isLoading: false }),
  })
);

const mockGetReceipt = jest.fn();
jest.mock("@services/payment", () => ({
  paymentService: {
    getPaymentByUid: jest.fn(async () => ({
      data: {
        pytuid: "PYT1",
        status: "paid",
        isManualEntry: false,
        currency: "USD",
      },
    })),
    getReceipt: (...args: unknown[]) => mockGetReceipt(...args),
  },
}));

// Pre-resolved thenable so React.use() reads it synchronously instead of suspending
const routeParams = { cuid: "C1", uid: "U1", pytuid: "PYT1" };
const params = Object.assign(Promise.resolve(routeParams), {
  status: "fulfilled",
  value: routeParams,
});

const SIGNAL_WAIT_MS = 30_000;
const POLL_INTERVAL_MS = 3_000;
const POLL_ATTEMPTS = 10;
const RECEIPT_URL = "https://s3.example/receipt.pdf";

const renderLogic = async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useTenantPaymentDetailLogic({ params }), {
    wrapper,
  });
  await waitFor(() =>
    expect(hook.result.current.payment?.status).toBe(PaymentRecordStatus.PAID)
  );
  return hook;
};

describe("useTenantPaymentDetailLogic — receipt download", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("downloads a ready receipt at once", async () => {
    mockGetReceipt.mockResolvedValueOnce({ status: "ready", url: RECEIPT_URL });
    const { result } = await renderLogic();

    await act(async () => result.current.handleDownloadReceipt());

    expect(mockGetReceipt).toHaveBeenCalledWith("C1", "PYT1");
    expect(mockOpenNotification).not.toHaveBeenCalled();
    expect(result.current.isDownloadingReceipt).toBe(false);
  });

  it("waits for the worker's signal when the receipt is queued", async () => {
    mockGetReceipt
      .mockResolvedValueOnce({ status: "queued" })
      .mockResolvedValueOnce({ status: "ready", url: RECEIPT_URL });
    const { result } = await renderLogic();

    await act(async () => result.current.handleDownloadReceipt());
    expect(result.current.isDownloadingReceipt).toBe(true);

    await act(async () =>
      paymentUpdatedHandler({ resourceUId: "PYT1", action: "document-ready" })
    );

    expect(mockGetReceipt).toHaveBeenCalledTimes(2);
    expect(mockOpenNotification).not.toHaveBeenCalled();
    expect(result.current.isDownloadingReceipt).toBe(false);
  });

  it("stops waiting and reports an error when the worker signals failure", async () => {
    mockGetReceipt.mockResolvedValueOnce({ status: "queued" });
    const { result } = await renderLogic();

    await act(async () => result.current.handleDownloadReceipt());
    await act(async () =>
      paymentUpdatedHandler({ resourceUId: "PYT1", action: "document-failed" })
    );

    expect(mockGetReceipt).toHaveBeenCalledTimes(1);
    expect(result.current.isDownloadingReceipt).toBe(false);
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "error",
      "Download failed",
      "Could not download the receipt."
    );
  });

  it("ignores a signal for another payment", async () => {
    mockGetReceipt.mockResolvedValueOnce({ status: "queued" });
    const { result } = await renderLogic();

    await act(async () => result.current.handleDownloadReceipt());
    await act(async () => paymentUpdatedHandler({ resourceUId: "OTHER" }));

    expect(mockGetReceipt).toHaveBeenCalledTimes(1);
    expect(result.current.isDownloadingReceipt).toBe(true);
  });

  it("polls when no signal arrives, then gives up", async () => {
    mockGetReceipt.mockResolvedValue({ status: "queued" });
    const { result } = await renderLogic();
    jest.useFakeTimers();

    await act(async () => result.current.handleDownloadReceipt());
    await act(async () => {
      jest.advanceTimersByTime(SIGNAL_WAIT_MS);
    });
    expect(mockGetReceipt).toHaveBeenCalledTimes(2);

    for (let attempt = 1; attempt < POLL_ATTEMPTS; attempt++) {
      await act(async () => {
        jest.advanceTimersByTime(POLL_INTERVAL_MS);
      });
    }
    expect(mockGetReceipt).toHaveBeenCalledTimes(1 + POLL_ATTEMPTS);

    await act(async () => {
      jest.advanceTimersByTime(POLL_INTERVAL_MS);
    });
    expect(result.current.isDownloadingReceipt).toBe(false);
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "error",
      "Download failed",
      "Could not download the receipt."
    );
  });

  it("sends one request when a poll and the signal land together", async () => {
    mockGetReceipt.mockResolvedValueOnce({ status: "queued" });
    const { result } = await renderLogic();
    jest.useFakeTimers();

    await act(async () => result.current.handleDownloadReceipt());

    let resolvePending: (value: unknown) => void = () => undefined;
    mockGetReceipt.mockImplementation(
      () => new Promise((resolve) => (resolvePending = resolve))
    );

    await act(async () => {
      jest.advanceTimersByTime(SIGNAL_WAIT_MS);
      paymentUpdatedHandler({ resourceUId: "PYT1" });
    });
    expect(mockGetReceipt).toHaveBeenCalledTimes(2);

    await act(async () =>
      resolvePending({ status: "ready", url: RECEIPT_URL })
    );
    expect(mockOpenNotification).not.toHaveBeenCalled();
    expect(result.current.isDownloadingReceipt).toBe(false);
  });
});
