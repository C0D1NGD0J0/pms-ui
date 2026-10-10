import React from "react";
import { paymentService } from "@services/payment";
import { maintenanceService } from "@services/maintenance";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useTenantServiceRequest } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/service-requests/hooks/useTenantServiceRequest";

jest.mock("@services/payment", () => ({
  paymentService: {
    listPayments: jest.fn(),
    ensureMaintenanceCharge: jest.fn(),
  },
}));
jest.mock("@services/maintenance", () => ({
  maintenanceService: {
    getRequest: jest.fn(),
    cancelRequest: jest.fn(),
  },
}));
jest.mock("@hooks/event/useEvent", () => ({ useEvent: jest.fn() }));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));
jest.mock("@hooks/useCardPayment", () => ({
  useCardPayment: () => ({
    confirmPayment: null,
    setConfirmPayment: jest.fn(),
    isRedirecting: false,
    isPaying: false,
    handlePayNow: jest.fn(),
    handleConfirmPay: jest.fn(),
    handlePayWithCard: jest.fn(),
  }),
}));
jest.mock(
  "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/hooks/useTenantPaymentMethod",
  () => ({ useTenantPaymentMethod: () => ({ paymentMethod: null }) })
);

const mockedPaymentService = paymentService as jest.Mocked<
  typeof paymentService
>;
const mockedMaintenanceService = maintenanceService as jest.Mocked<
  typeof maintenanceService
>;

const CUID = "C1";
const MRUID = "MR1";
const UID = "U1";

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

describe("useTenantServiceRequest", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedMaintenanceService.getRequest.mockResolvedValue({
      data: {
        mruid: MRUID,
        isBillable: true,
        invoice: { status: "approved", amountInCents: 12500 },
      },
    } as any);
    mockedPaymentService.listPayments.mockResolvedValue({
      data: { items: [] },
    } as any);
    mockedPaymentService.ensureMaintenanceCharge.mockResolvedValue({
      pytuid: "PYT1",
    });
  });

  it("ensures the maintenance charge with only cuid and mruid (no amount)", async () => {
    renderHook(() => useTenantServiceRequest(CUID, MRUID, UID), {
      wrapper: createWrapper(),
    });

    await waitFor(() =>
      expect(mockedPaymentService.ensureMaintenanceCharge).toHaveBeenCalled()
    );
    expect(mockedPaymentService.ensureMaintenanceCharge).toHaveBeenCalledTimes(
      1
    );
    const callArgs = mockedPaymentService.ensureMaintenanceCharge.mock.calls[0];
    expect(callArgs).toEqual([CUID, MRUID]);
  });

  it("does not ensure a charge when a linked payment already exists", async () => {
    mockedPaymentService.listPayments.mockResolvedValue({
      data: { items: [{ pytuid: "PYT1" }] },
    } as any);

    const { result } = renderHook(
      () => useTenantServiceRequest(CUID, MRUID, UID),
      { wrapper: createWrapper() }
    );

    await waitFor(() => expect(result.current.linkedPayment).not.toBeNull());
    expect(mockedPaymentService.ensureMaintenanceCharge).not.toHaveBeenCalled();
  });
});
