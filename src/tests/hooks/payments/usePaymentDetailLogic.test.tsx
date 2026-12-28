import { renderHook, waitFor, act } from "@testing-library/react";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentRecord,
} from "@interfaces/payment.interface";
import { usePaymentDetailLogic } from "@app/(protectedRoutes)/payments/[cuid]/[pytuid]/hook/usePaymentDetailLogic";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@hooks/useExternalLink", () => ({
  useExternalLink: () => ({ openExternal: jest.fn(), ExternalLinkModal: null }),
}));
const mockOpenNotification = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));

const mockPermissions = {
  canUpdatePayment: jest.fn(() => true),
  canManagePayment: jest.fn(() => true),
};
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => mockPermissions,
}));

const mockPromptUpgrade = jest.fn();
const mockVendorAccess = {
  included: true,
  locked: false,
  visible: true,
  promptUpgrade: mockPromptUpgrade,
};
jest.mock("@hooks/useFeatureAccess", () => ({
  useFeatureAccess: () => mockVendorAccess,
}));

const mockRefundPayment = jest.fn();
const mockCancelPayment = jest.fn();
let mockPayment: Partial<PaymentRecord> | null = null;
jest.mock("@app/(protectedRoutes)/payments/[cuid]/hooks", () => ({
  usePayment: () => ({
    payment: mockPayment,
    isLoading: false,
    cancelPayment: mockCancelPayment,
    isCancelling: false,
    refundPayment: mockRefundPayment,
    isRefunding: false,
    payVendor: jest.fn(),
    isPayingVendor: false,
    releaseDeposit: jest.fn(),
    isReleasingDeposit: false,
    reviewPayment: jest.fn(),
    isReviewing: false,
  }),
}));

// Pre-resolved thenable so React.use() reads it synchronously instead of suspending
const routeParams = { cuid: "C1", pytuid: "PYT1" };
const params = Object.assign(Promise.resolve(routeParams), {
  status: "fulfilled",
  value: routeParams,
});

const onlinePaid: Partial<PaymentRecord> = {
  pytuid: "PYT1",
  status: PaymentRecordStatus.PAID,
  paymentType: PaymentRecordType.MAINTENANCE,
  baseAmount: 20000,
  currency: "USD",
  gatewayChargeId: "ch_1",
  refund: { amount: 5000 },
};

const renderLogic = async () => {
  const hook = renderHook(() => usePaymentDetailLogic({ params }));
  await waitFor(() => expect(hook.result.current.cuid).toBe("C1"));
  return hook;
};

describe("usePaymentDetailLogic", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPermissions.canUpdatePayment.mockReturnValue(true);
    mockPermissions.canManagePayment.mockReturnValue(true);
    mockPayment = onlinePaid;
    Object.assign(mockVendorAccess, {
      included: true,
      locked: false,
      visible: true,
    });
  });

  describe("total", () => {
    it("is the base amount when the landlord pays the bank fee", async () => {
      const { result } = await renderLogic();
      expect(result.current.totalAmount).toBe(20000);
    });

    it("adds the bank fee the tenant paid", async () => {
      mockPayment = { ...onlinePaid, tenantFee: 250 };
      const { result } = await renderLogic();
      expect(result.current.totalAmount).toBe(20250);
      // Refunds stay capped at the rent; the fee is non-refundable
      expect(result.current.refundableAmount).toBe(15000);
    });
  });

  describe("refunds", () => {
    it("caps refunds at the remaining amount and flags partial refunds", async () => {
      const { result } = await renderLogic();

      expect(result.current.alreadyRefundedAmount).toBe(5000);
      expect(result.current.refundableAmount).toBe(15000);
      expect(result.current.isPartiallyRefunded).toBe(true);
      expect(result.current.canRefund).toBe(true);
    });

    it("rejects an amount above the remaining refundable amount", async () => {
      const { result } = await renderLogic();

      act(() => result.current.setRefundAmount("150.01"));
      await act(() => result.current.handleRefundPayment());

      expect(mockRefundPayment).not.toHaveBeenCalled();
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Invalid refund amount",
        expect.any(String)
      );
    });

    it("hides the refund action once fully refunded", async () => {
      mockPayment = { ...onlinePaid, refund: { amount: 20000 } };
      const { result } = await renderLogic();

      expect(result.current.canRefund).toBe(false);
    });

    it("asks for vendor payout reversal when the API returns the error code", async () => {
      mockRefundPayment.mockRejectedValueOnce({
        response: {
          data: {
            message: "Refund requires reversing the vendor transfer.",
            code: "VENDOR_PAYOUT_REVERSAL_REQUIRED",
          },
        },
      });
      const { result } = await renderLogic();

      act(() => result.current.setRefundAmount("50"));
      await act(() => result.current.handleRefundPayment());

      expect(result.current.vendorReversalRequired).toBe(true);
    });

    it("retries with reverseVendorTransfer after the PM confirms", async () => {
      mockRefundPayment
        .mockRejectedValueOnce({
          response: {
            data: {
              message:
                "The vendor has already been paid for this maintenance request. To refund the tenant, confirm that the vendor payout should be reversed (reverseVendorTransfer: true).",
            },
          },
        })
        .mockResolvedValueOnce({ success: true });
      const { result } = await renderLogic();

      act(() => result.current.setRefundAmount("50"));
      await act(() => result.current.handleRefundPayment());

      expect(result.current.vendorReversalRequired).toBe(true);

      await act(() => result.current.handleConfirmVendorReversal());

      expect(mockRefundPayment).toHaveBeenLastCalledWith({
        amount: 5000,
        reverseVendorTransfer: true,
      });
      expect(result.current.vendorReversalRequired).toBe(false);
    });
  });

  describe("vendor payout", () => {
    const maintenanceWithPayout = (status: string) => ({
      ...onlinePaid,
      maintenanceRequestUid: "MR1",
      vendorPayout: { status } as PaymentRecord["vendorPayout"],
    });

    it("offers Pay Vendor while the payout is pending", async () => {
      mockPayment = maintenanceWithPayout("pending");
      const { result } = await renderLogic();
      expect(result.current.canPayVendor).toBe(true);
    });

    it.each(["processing", "paid"])(
      "hides Pay Vendor once the payout is %s",
      async (status) => {
        mockPayment = maintenanceWithPayout(status);
        const { result } = await renderLogic();
        expect(result.current.canPayVendor).toBe(false);
      }
    );

    it("hides Pay Vendor from non-admins when the plan lacks vendor management", async () => {
      mockPayment = maintenanceWithPayout("pending");
      Object.assign(mockVendorAccess, {
        included: false,
        locked: false,
        visible: false,
      });
      const { result } = await renderLogic();
      expect(result.current.canPayVendor).toBe(false);
    });

    it("locks Pay Vendor for admins and prompts an upgrade instead of opening the modal", async () => {
      mockPayment = maintenanceWithPayout("pending");
      Object.assign(mockVendorAccess, {
        included: false,
        locked: true,
        visible: true,
      });
      const { result } = await renderLogic();
      expect(result.current.canPayVendor).toBe(true);
      expect(result.current.isPayVendorLocked).toBe(true);

      act(() => result.current.handleOpenPayVendor());
      expect(mockPromptUpgrade).toHaveBeenCalled();
      expect(result.current.showPayVendorModal).toBe(false);
    });
  });

  describe("manage permission", () => {
    it("gates release-deposit and review on canManagePayment, not canUpdatePayment", async () => {
      mockPayment = {
        ...onlinePaid,
        status: PaymentRecordStatus.PENDING_REFUND,
        managerReviewRequired: true,
      };
      mockPermissions.canManagePayment.mockReturnValue(false);
      const { result, rerender } = await renderLogic();

      expect(result.current.canReleaseDeposit).toBe(false);
      expect(result.current.canReview).toBe(false);

      mockPermissions.canManagePayment.mockReturnValue(true);
      mockPermissions.canUpdatePayment.mockReturnValue(false);
      rerender();

      expect(result.current.canReleaseDeposit).toBe(true);
      expect(result.current.canReview).toBe(true);
    });
  });

  describe("voiding manual payments", () => {
    const manualPaid: Partial<PaymentRecord> = {
      pytuid: "PYT1",
      status: PaymentRecordStatus.PAID,
      paymentType: PaymentRecordType.RENT,
      baseAmount: 20000,
      isManualEntry: true,
    };

    it("lets managers void a manual PAID entry", async () => {
      mockPayment = manualPaid;
      const { result } = await renderLogic();

      expect(result.current.isVoidingManualPayment).toBe(true);
      expect(result.current.canCancel).toBe(true);
    });

    it("hides voiding without the manage permission", async () => {
      mockPayment = manualPaid;
      mockPermissions.canManagePayment.mockReturnValue(false);
      const { result } = await renderLogic();

      expect(result.current.canCancel).toBe(false);
    });

    it("requires a reason and sends it", async () => {
      mockPayment = manualPaid;
      const { result } = await renderLogic();

      await act(() => result.current.handleCancelPayment());
      expect(mockCancelPayment).not.toHaveBeenCalled();

      act(() => result.current.setCancelReason("  Cheque bounced "));
      await act(() => result.current.handleCancelPayment());
      expect(mockCancelPayment).toHaveBeenCalledWith("Cheque bounced");
    });

    it("cancels open charges without a reason", async () => {
      mockPayment = { ...manualPaid, status: PaymentRecordStatus.OVERDUE };
      const { result } = await renderLogic();

      await act(() => result.current.handleCancelPayment());
      expect(mockCancelPayment).toHaveBeenCalledWith(undefined);
    });
  });
});
