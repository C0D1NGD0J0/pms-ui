import React from "react";
import { act } from "@testing-library/react";
import { paymentService } from "@services/payment";
import { usePaymentsList } from "@hooks/usePaymentsList";
import { renderHook, waitFor } from "@testing-library/react";
import { EventTypes, events } from "@services/events/eventSystem";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

jest.mock("@services/payment");
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

const mockPaymentService = paymentService as jest.Mocked<typeof paymentService>;

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const QueryWrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  QueryWrapper.displayName = "QueryWrapper";
  return QueryWrapper;
};

const TEST_CUID = "tenant-client-001";
const TEST_TENANT_UID = "tenant-user-001";

describe("usePaymentsList (tenant) — PAYMENT_UPDATED SSE integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    events.clearAllHandlers();

    mockPaymentService.listPayments.mockResolvedValue({
      data: { items: [], pagination: { total: 0, page: 1, limit: 10 } },
    } as any);

    mockPaymentService.getPaymentStats.mockResolvedValue({
      data: { totalCollected: 0, collectionRate: 0 },
    } as any);
  });

  afterEach(() => {
    events.clearAllHandlers();
  });

  it("refetches listPayments when PAYMENT_UPDATED event fires", async () => {
    renderHook(
      () => usePaymentsList(TEST_CUID, { tenantUid: TEST_TENANT_UID }),
      {
        wrapper: createWrapper(),
      }
    );

    await waitFor(() => {
      expect(mockPaymentService.listPayments).toHaveBeenCalledTimes(1);
    });

    act(() => {
      events.publish(EventTypes.PAYMENT_UPDATED, null);
    });

    await waitFor(() => {
      expect(mockPaymentService.listPayments).toHaveBeenCalledTimes(2);
    });
  });

  it("refetches getPaymentStats when PAYMENT_UPDATED event fires", async () => {
    renderHook(
      () => usePaymentsList(TEST_CUID, { tenantUid: TEST_TENANT_UID }),
      {
        wrapper: createWrapper(),
      }
    );

    await waitFor(() => {
      expect(mockPaymentService.getPaymentStats).toHaveBeenCalledTimes(1);
    });

    act(() => {
      events.publish(EventTypes.PAYMENT_UPDATED, null);
    });

    await waitFor(() => {
      expect(mockPaymentService.getPaymentStats).toHaveBeenCalledTimes(2);
    });
  });

  it("scopes the list and stats requests by tenant uid", async () => {
    renderHook(
      () => usePaymentsList(TEST_CUID, { tenantUid: TEST_TENANT_UID }),
      {
        wrapper: createWrapper(),
      }
    );

    await waitFor(() => {
      expect(mockPaymentService.listPayments).toHaveBeenCalledWith(
        TEST_CUID,
        expect.objectContaining({ tenantUid: TEST_TENANT_UID })
      );
    });
    expect(mockPaymentService.getPaymentStats).toHaveBeenCalledWith(
      TEST_CUID,
      TEST_TENANT_UID
    );
  });

  it("does not fetch when cuid is empty", () => {
    renderHook(() => usePaymentsList("", { tenantUid: TEST_TENANT_UID }), {
      wrapper: createWrapper(),
    });
    expect(mockPaymentService.listPayments).not.toHaveBeenCalled();
    expect(mockPaymentService.getPaymentStats).not.toHaveBeenCalled();
  });
});
