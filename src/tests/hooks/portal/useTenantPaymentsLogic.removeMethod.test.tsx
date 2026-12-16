import React from "react";
import { renderHook, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useTenantPaymentsLogic } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/hooks/useTenantPaymentsLogic";

const CUID = "client-abc";
const UID = "user-xyz";

jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return { ...actual, use: jest.fn(() => ({ cuid: CUID, uid: UID })) };
});

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ user: { client: { cuid: CUID } } }),
}));

jest.mock("@services/lease", () => ({
  leaseService: {
    getFilteredLeases: jest.fn().mockResolvedValue({ items: [] }),
  },
}));

jest.mock("@hooks/useTour", () => ({ useTour: jest.fn() }));

jest.mock("@hooks/usePaymentsList", () => ({
  usePaymentsList: () => ({
    payments: [],
    stats: null,
    isLoading: false,
    statusFilter: "all",
    handleStatusFilter: jest.fn(),
    payingPytuid: null,
  }),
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

const mockOpenNotification = jest.fn();
const mockConfirm = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    openNotification: mockOpenNotification,
    confirm: mockConfirm,
  }),
}));

const mockHandleMutationError = jest.fn();
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: mockHandleMutationError }),
}));

const mockRemovePaymentMethod = jest.fn();
let mockPaymentMethod: Record<string, unknown> | null = null;
jest.mock(
  "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/payments/hooks/useTenantPaymentMethod",
  () => ({
    useTenantPaymentMethod: () => ({
      paymentMethod: mockPaymentMethod,
      isLoading: false,
      removePaymentMethod: mockRemovePaymentMethod,
      isRemoving: false,
      updatePaymentMethod: jest.fn(),
      setupCardPaymentMethod: jest.fn(),
    }),
  })
);

const renderLogic = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(
    () =>
      useTenantPaymentsLogic({
        params: Promise.resolve({ cuid: CUID, uid: UID }),
      }),
    { wrapper }
  );
};

/** Runs the onSuccess / onError the hook passed to removePaymentMethod. */
const lastRemoveCallbacks = () =>
  mockRemovePaymentMethod.mock.calls.at(-1)?.[1] as {
    onSuccess: () => void;
    onError: (error: unknown) => void;
  };

describe("useTenantPaymentsLogic — removing a payment method", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPaymentMethod = null;
  });

  it("asks before removing a Paystack saved card, and removes it only on confirm", () => {
    mockPaymentMethod = { provider: "paystack", hasPaymentMethod: true };
    const { result } = renderLogic();

    act(() => result.current.handleRemoveMethod());

    expect(mockRemovePaymentMethod).not.toHaveBeenCalled();
    expect(mockConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Remove saved card?",
        confirmText: "Remove",
        type: "warning",
      })
    );

    act(() => mockConfirm.mock.calls[0][0].onConfirm());
    expect(mockRemovePaymentMethod).toHaveBeenCalledTimes(1);
  });

  it("removes a Stripe payment method straight away", () => {
    mockPaymentMethod = { provider: "stripe", hasPaymentMethod: true };
    const { result } = renderLogic();

    act(() => result.current.handleRemoveMethod());

    expect(mockConfirm).not.toHaveBeenCalled();
    expect(mockRemovePaymentMethod).toHaveBeenCalledTimes(1);
  });

  it("shows a translated success message", () => {
    mockPaymentMethod = { provider: "stripe", hasPaymentMethod: true };
    const { result } = renderLogic();

    act(() => result.current.handleRemoveMethod());
    act(() => lastRemoveCallbacks().onSuccess());

    expect(mockOpenNotification).toHaveBeenCalledWith(
      "success",
      "Payment method removed",
      "It won't be used for future payments."
    );
  });

  it("reports a failure through the shared error handler", () => {
    mockPaymentMethod = { provider: "stripe", hasPaymentMethod: true };
    const { result } = renderLogic();
    const error = new Error("network");

    act(() => result.current.handleRemoveMethod());
    act(() => lastRemoveCallbacks().onError(error));

    expect(mockHandleMutationError).toHaveBeenCalledWith(
      error,
      "Could not remove the payment method. Please try again."
    );
  });
});
