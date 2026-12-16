import axios from "@configs/axios";
import { paymentService } from "@services/payment";

jest.mock("@configs/axios");
jest.mock("@utils/helpers", () => ({
  ...jest.requireActual("@utils/helpers"),
  getPaymentProcessorUrls: jest.fn().mockReturnValue({
    kycReturnUrl:
      "https://app.example.com/client/test-cuid/account_settings/payment/success",
    refreshUrl:
      "https://app.example.com/client/test-cuid/account_settings/payment/refresh",
    accountUpdateReturnUrl:
      "https://app.example.com/client/test-cuid/account_settings?activeTab=payment",
  }),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

const CUID = "test-cuid";
const PYTUID = "PYT001";
const BASE = "/api/v1/payments";

describe("PaymentService", () => {
  beforeEach(() => jest.clearAllMocks());

  // ── createConnectAccount ────────────────────────────────────────────────

  describe("createConnectAccount", () => {
    it("should POST to payout-account and return account data", async () => {
      const mockResponse = {
        success: true,
        data: {
          accountId: "acct_123",
          chargesEnabled: false,
          payoutsEnabled: false,
          detailsSubmitted: false,
        },
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await paymentService.createConnectAccount(CUID, {
        email: "user@example.com",
        country: "US",
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}/payout-account`,
        { email: "user@example.com", country: "US" },
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(result.success).toBe(true);
      expect(result.data.accountId).toBe("acct_123");
    });

    it("should rethrow on network error", async () => {
      mockedAxios.post.mockRejectedValue(new Error("Network error"));
      await expect(
        paymentService.createConnectAccount(CUID, {
          email: "a@b.com",
          country: "US",
        })
      ).rejects.toThrow("Network error");
    });
  });

  // ── getOnboardingLink ───────────────────────────────────────────────────

  describe("getOnboardingLink", () => {
    it("should GET onboarding link and send returnUrl + refreshUrl as params", async () => {
      const mockResponse = {
        success: true,
        data: { url: "https://connect.example.com/onboard/123", expiresAt: 0 },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getOnboardingLink(CUID);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `${BASE}/${CUID}/payout-account/onboard`,
        expect.objectContaining({
          returnUrl:
            "https://app.example.com/client/test-cuid/account_settings/payment/success",
          refreshUrl:
            "https://app.example.com/client/test-cuid/account_settings/payment/refresh",
        })
      );
      expect(result.success).toBe(true);
      expect(result.data.url).toBe("https://connect.example.com/onboard/123");
    });
  });

  // ── getAccountUpdateLink ────────────────────────────────────────────────

  describe("getAccountUpdateLink", () => {
    it("should GET account update link with accountUpdateReturnUrl param", async () => {
      const mockResponse = {
        success: true,
        data: { url: "https://connect.example.com/update/123", expiresAt: 0 },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getAccountUpdateLink(CUID);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `${BASE}/${CUID}/payout-account/update`,
        expect.objectContaining({
          returnUrl:
            "https://app.example.com/client/test-cuid/account_settings?activeTab=payment",
          refreshUrl:
            "https://app.example.com/client/test-cuid/account_settings/payment/refresh",
        })
      );
      expect(result.data.url).toBe("https://connect.example.com/update/123");
    });
  });

  // ── listPayments ────────────────────────────────────────────────────────

  describe("listPayments", () => {
    it("should GET payments with no query string when filters are omitted", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { items: [], total: 0 },
      });

      await paymentService.listPayments(CUID);

      expect(mockedAxios.get).toHaveBeenCalledWith(`${BASE}/${CUID}`);
    });

    it("should not append keys with undefined values", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { items: [], total: 0 },
      });

      await paymentService.listPayments(CUID, { status: undefined, page: 1 });

      const [calledUrl] = (mockedAxios.get as jest.Mock).mock.calls[0];
      expect(calledUrl).not.toContain("status");
      expect(calledUrl).toContain("page=1");
    });
  });

  // ── cancelPayment ───────────────────────────────────────────────────────

  describe("cancelPayment", () => {
    it("should send the void reason when provided", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await paymentService.cancelPayment(CUID, PYTUID, "Cheque bounced");

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${PYTUID}/cancel`,
        { reason: "Cheque bounced" },
        { formId: `cancel-payment-${PYTUID}` }
      );
    });
  });

  // ── ensureMaintenanceCharge ─────────────────────────────────────────────

  describe("ensureMaintenanceCharge", () => {
    it("should POST only the mruid (amount is derived server-side)", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });

      await paymentService.ensureMaintenanceCharge(CUID, "MR001");

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}/maintenance-charge/ensure`,
        { mruid: "MR001" },
        { formId: "ensure-maintenance-charge-MR001" }
      );
    });
  });

  // ── refundPayment ───────────────────────────────────────────────────────

  describe("refundPayment", () => {
    it("should POST to refund endpoint with amount and reason", async () => {
      const mockResponse = {
        success: true,
        data: { pytuid: PYTUID, status: "REFUNDED" },
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await paymentService.refundPayment(CUID, PYTUID, {
        amount: 50000,
        reason: "Partial refund",
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${PYTUID}/refund`,
        { amount: 50000, reason: "Partial refund" },
        { formId: `refund-payment-${PYTUID}` }
      );
      expect(result.success).toBe(true);
    });

    it("should pass reverseVendorTransfer through", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });

      await paymentService.refundPayment(CUID, PYTUID, {
        amount: 1000,
        reverseVendorTransfer: true,
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${PYTUID}/refund`,
        { amount: 1000, reverseVendorTransfer: true },
        { formId: `refund-payment-${PYTUID}` }
      );
    });
  });

  // ── createRentPayment ───────────────────────────────────────────────────

  describe("createRentPayment", () => {
    it("should POST the payment with the create-payment formId", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });
      const paymentData = {
        leaseId: "lease_123",
        tenantUid: "tenant_123",
        paymentType: "rent",
        dueDate: "2024-02-01T00:00:00.000Z",
      };

      await paymentService.createRentPayment(CUID, paymentData);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}`,
        paymentData,
        { formId: "create-payment" }
      );
    });
  });

  // ── recordManualPayment / submitPaymentProof (multipart) ────────────────

  describe("recordManualPayment", () => {
    it("should POST the receipt FormData as multipart", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });
      const formData = new FormData();
      formData.append("amount", "150000");
      formData.append("receipt.file", new Blob(["test"]), "receipt.pdf");

      await paymentService.recordManualPayment(CUID, formData);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}/manual_entry`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          formId: "record-manual-payment",
        }
      );
    });
  });

  describe("submitPaymentProof", () => {
    it("should POST the receipt and details as multipart to the proof route", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });
      const formData = new FormData();

      await paymentService.submitPaymentProof(CUID, PYTUID, formData);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${PYTUID}/proof`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          formId: `payment-proof-${PYTUID}`,
        }
      );
    });
  });

  describe("reviewPayment", () => {
    it("should send the approve / reject decision with the notes", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await paymentService.reviewPayment(CUID, PYTUID, {
        decision: "reject",
        notes: "Not on our statement",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${PYTUID}/review`,
        { decision: "reject", notes: "Not on our statement" },
        { formId: `review-payment-${PYTUID}` }
      );
    });
  });

  // ── getReceipt ──────────────────────────────────────────────────────────

  describe("getReceipt", () => {
    it("should unwrap the signed link when the receipt is ready", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { status: "ready", url: "https://s3/signed" },
      });

      const result = await paymentService.getReceipt(CUID, PYTUID);

      expect(result).toEqual({ status: "ready", url: "https://s3/signed" });
    });

    it("should unwrap a queued receipt", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { status: "queued" },
      });

      expect(await paymentService.getReceipt(CUID, PYTUID)).toEqual({
        status: "queued",
      });
    });
  });

  // ── payouts ─────────────────────────────────────────────────────────────

  describe("payouts", () => {
    it("should request an instant payout with no amount (the server decides it)", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });

      await paymentService.requestInstantPayout(CUID);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}/payout-account/instant-payout`,
        {},
        { formId: `instant-payout-${CUID}` }
      );
    });

    it("should add a bank account with POST and change it with PATCH, each guarded against double submits", async () => {
      const body = { bankCode: "058", accountNumber: "0123456789" };
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await paymentService.addPayoutBankAccount(CUID, body);
      await paymentService.changePayoutBankAccount(CUID, body);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}/payout-account/bank`,
        body,
        { formId: "add-payout-bank-account" }
      );
      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/payout-account/bank`,
        body,
        { formId: "change-payout-bank-account" }
      );
    });
  });

  // ── confirmCardCheckout ─────────────────────────────────────────────────

  describe("confirmCardCheckout", () => {
    it("should send the checkout reference as a query param", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { status: "paid" },
      });

      await paymentService.confirmCardCheckout(CUID, PYTUID, "psk-abc");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${PYTUID}/card-checkout/confirm`,
        { reference: "psk-abc" }
      );
    });
  });
});
