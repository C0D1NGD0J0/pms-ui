import React from "react";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useRecordPaymentForm } from "@app/(protectedRoutes)/payments/[cuid]/hooks/useRecordPaymentForm";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentMethod,
} from "@interfaces/payment.interface";

jest.mock("@services/payment");
jest.mock("@services/lease");
jest.mock("@services/property");
jest.mock("@services/propertyUnit");
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ client: { settings: { currency: "USD" } } }),
}));
let mockFeatures: string[] = [];
jest.mock("@hooks/contexts/EntitlementsContext", () => ({
  useEntitlements: () => ({
    hasFeature: (feature: string) => mockFeatures.includes(feature),
  }),
}));
const mockOpenNotification = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));

const mockPaymentService = paymentService as jest.Mocked<typeof paymentService>;
const mockLeaseService = leaseService as jest.Mocked<typeof leaseService>;

const CUID = "client-1";

const rentCharge = {
  pytuid: "PYT-RENT-9",
  paymentType: PaymentRecordType.RENT,
  status: PaymentRecordStatus.OVERDUE,
  baseAmount: 150000,
  amount: 150000,
  processingFee: 0,
  currency: "USD",
  dueDate: "2026-09-01",
  period: { month: 9, year: 2026 },
  tenant: { fullName: "John Doe" },
  property: "123 Main",
  paymentMethod: PaymentMethod.ONLINE,
};

const lateFeeCharge = {
  ...rentCharge,
  pytuid: "PYT-LATE-1",
  paymentType: PaymentRecordType.LATE_FEE,
  baseAmount: 5000,
};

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
  Wrapper.displayName = "Wrapper";
  return Wrapper;
};

const submit = (result: { current: ReturnType<typeof useRecordPaymentForm> }) =>
  act(() => {
    result.current.handleSubmit({
      preventDefault: jest.fn(),
    } as unknown as React.FormEvent);
  });

const getSentFormData = (): FormData =>
  mockPaymentService.recordManualPayment.mock.calls[0][1] as FormData;

describe("useRecordPaymentForm — settling open charges", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLeaseService.getFilteredLeases.mockResolvedValue({
      items: [
        {
          luid: "LUID-1",
          tenant: {
            id: "mongo-tenant-user-1",
            uid: "TENANT-UID-1",
            fullName: "John Doe",
          },
          propertyAddress: "123 Main",
        },
      ],
      pagination: { currentPage: 1, totalPages: 1 },
    } as any);
    mockPaymentService.listPayments.mockResolvedValue({
      success: true,
      data: { items: [rentCharge, lateFeeCharge], pagination: {} },
    } as any);
  });

  const renderWithLease = async () => {
    const hook = renderHook(() => useRecordPaymentForm(CUID), {
      wrapper: createWrapper(),
    });
    await waitFor(() =>
      expect(mockLeaseService.getFilteredLeases).toHaveBeenCalled()
    );
    act(() => hook.result.current.handleLeaseChange("lease:LUID-1"));
    await waitFor(() =>
      expect(hook.result.current.chargeOptions.length).toBeGreaterThan(0)
    );
    return hook;
  };

  it("fetches open PENDING/OVERDUE/FAILED charges for the selected lease", async () => {
    await renderWithLease();

    expect(mockPaymentService.listPayments).toHaveBeenCalledWith(CUID, {
      luid: "LUID-1",
      status: "pending,overdue,failed",
      limit: 50,
    });
  });

  it("only offers charges of the selected payment type", async () => {
    const { result } = await renderWithLease();

    expect(result.current.chargeOptions.map((o) => o.value)).toEqual([
      "PYT-RENT-9",
    ]);

    act(() =>
      result.current.handlePaymentTypeChange(PaymentRecordType.LATE_FEE)
    );

    expect(result.current.chargeOptions.map((o) => o.value)).toEqual([
      "PYT-LATE-1",
    ]);
  });

  it("prefills the amount from the chosen charge and sends pytuid + the charge period", async () => {
    mockPaymentService.recordManualPayment.mockResolvedValue({
      success: true,
      data: { pytuid: "PYT-RENT-9", manualEntryOutcome: "settled" },
    });
    const { result } = await renderWithLease();

    act(() => result.current.handleChargeChange("PYT-RENT-9"));
    expect(result.current.form.values.baseAmount).toBe(1500);
    expect(result.current.selectedCharge?.pytuid).toBe("PYT-RENT-9");

    // Paid in October — the period must come from the charge (September), not paidAt
    act(() => result.current.form.setFieldValue("paidAt", "2026-10-02"));
    submit(result);

    await waitFor(() =>
      expect(mockPaymentService.recordManualPayment).toHaveBeenCalled()
    );
    const sent = getSentFormData();
    expect(sent.get("pytuid")).toBe("PYT-RENT-9");
    expect(sent.get("tenantUid")).toBe("TENANT-UID-1");
    expect(sent.get("tenantId")).toBeNull();
    expect(sent.get("status")).toBe("paid");
    expect(sent.get("baseAmount")).toBe("150000");
    expect(sent.get("period[month]")).toBe("9");
    expect(sent.get("period[year]")).toBe("2026");

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "success",
        "Charge Settled",
        expect.any(String)
      )
    );
  });

  it("reports a newly created record when no charge was settled", async () => {
    mockPaymentService.recordManualPayment.mockResolvedValue({
      success: true,
      data: { pytuid: "PYT-NEW", manualEntryOutcome: "created" },
    });
    const { result } = await renderWithLease();

    act(() => {
      result.current.handlePaymentTypeChange(
        PaymentRecordType.SECURITY_DEPOSIT
      );
      result.current.form.setFieldValue("baseAmount", 900);
      result.current.form.setFieldValue("paidAt", "2026-10-01");
    });
    submit(result);

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "success",
        "Payment Recorded",
        expect.any(String)
      )
    );
    expect(getSentFormData().get("pytuid")).toBeNull();
  });

  it("surfaces the 'choose the charge' error on the charge field", async () => {
    mockPaymentService.recordManualPayment.mockRejectedValue({
      response: {
        data: {
          message:
            "This tenant has 2 open rent charge(s) that this payment could be for. Choose the charge being paid (pytuid) so it is settled instead of recorded twice.",
        },
      },
    });
    const { result } = await renderWithLease();

    act(() => {
      result.current.form.setFieldValue("baseAmount", 1500);
      result.current.form.setFieldValue("paidAt", "2026-10-01");
    });
    submit(result);

    await waitFor(() =>
      expect(result.current.form.errors.pytuid).toMatch(
        /select the charge being paid/i
      )
    );
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "error",
      "Payment Not Recorded",
      expect.stringMatching(/select the charge being paid/i)
    );
  });

  it("maps the AMOUNT_MISMATCH code to the amount field regardless of wording", async () => {
    mockPaymentService.recordManualPayment.mockRejectedValue({
      response: {
        data: {
          message: "Montant incorrect",
          code: "AMOUNT_MISMATCH",
        },
      },
    });
    const { result } = await renderWithLease();

    act(() => {
      result.current.form.setFieldValue("baseAmount", 1500);
      result.current.form.setFieldValue("paidAt", "2026-10-01");
    });
    submit(result);

    await waitFor(() =>
      expect(result.current.form.errors.baseAmount).toMatch(
        /must match the charge being settled exactly/i
      )
    );
    expect(result.current.form.errors.pytuid).toBeUndefined();
  });

  it("blocks a payment date in the future", async () => {
    const { result } = renderHook(() => useRecordPaymentForm(CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.form.setFieldValue("baseAmount", 100);
      result.current.form.setFieldValue("paidAt", "2999-01-01");
    });
    submit(result);

    expect(result.current.form.errors.paidAt).toBe(
      "Payment date cannot be in the future"
    );
    expect(mockPaymentService.recordManualPayment).not.toHaveBeenCalled();
  });
});

describe("useRecordPaymentForm — receipt scanning", () => {
  const receipt = new File(["receipt"], "receipt.pdf", {
    type: "application/pdf",
  });

  const uploadReceipt = () => {
    const { result } = renderHook(() => useRecordPaymentForm(CUID), {
      wrapper: createWrapper(),
    });
    act(() =>
      result.current.handleFileChange({
        target: { files: [receipt] },
      } as unknown as React.ChangeEvent<HTMLInputElement>)
    );
    return result;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockLeaseService.getFilteredLeases.mockResolvedValue({
      items: [],
      pagination: { currentPage: 1, totalPages: 1 },
    } as any);
    mockPaymentService.scanReceipt.mockResolvedValue({ data: {} } as any);
  });

  afterEach(() => {
    mockFeatures = [];
  });

  it("scans an uploaded receipt with AI when the plan includes it", async () => {
    mockFeatures = ["aiInvoiceScanning"];
    const result = uploadReceipt();

    expect(result.current.receiptFile).toBe(receipt);
    await waitFor(() =>
      expect(mockPaymentService.scanReceipt).toHaveBeenCalledWith(CUID, receipt)
    );
  });

  it("keeps the upload but skips the AI scan when the plan lacks it", () => {
    const result = uploadReceipt();

    expect(result.current.receiptFile).toBe(receipt);
    expect(mockPaymentService.scanReceipt).not.toHaveBeenCalled();
  });
});
