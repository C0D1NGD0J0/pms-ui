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
          params: {
            returnUrl:
              "https://app.example.com/client/test-cuid/account_settings/payment/success",
            refreshUrl:
              "https://app.example.com/client/test-cuid/account_settings/payment/refresh",
          },
        })
      );
      expect(result.success).toBe(true);
      expect(result.data.url).toBe("https://connect.example.com/onboard/123");
    });

    it("should rethrow on error", async () => {
      mockedAxios.get.mockRejectedValue(new Error("Unauthorized"));
      await expect(paymentService.getOnboardingLink(CUID)).rejects.toThrow(
        "Unauthorized"
      );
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
          params: {
            returnUrl:
              "https://app.example.com/client/test-cuid/account_settings?activeTab=payment",
            refreshUrl:
              "https://app.example.com/client/test-cuid/account_settings/payment/refresh",
          },
        })
      );
      expect(result.data.url).toBe("https://connect.example.com/update/123");
    });
  });

  // ── getDashboardLink ────────────────────────────────────────────────────

  describe("getDashboardLink", () => {
    it("should GET dashboard link for the given cuid", async () => {
      const mockResponse = {
        success: true,
        data: { url: "https://dashboard.example.com/express", expiresAt: 0 },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getDashboardLink(CUID);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `${BASE}/${CUID}/payout-account/dashboard`
      );
      expect(result.data.url).toBe("https://dashboard.example.com/express");
    });
  });

  // ── getPaymentByUid ─────────────────────────────────────────────────────

  describe("getPaymentByUid", () => {
    it("should GET a single payment by its uid", async () => {
      const mockResponse = {
        success: true,
        data: { pytuid: PYTUID, status: "PAID" },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getPaymentByUid(CUID, PYTUID);

      expect(mockedAxios.get).toHaveBeenCalledWith(`${BASE}/${CUID}/${PYTUID}`);
      expect(result.data.pytuid).toBe(PYTUID);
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

    it("should append status and page as query params", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { items: [], total: 0 },
      });

      await paymentService.listPayments(CUID, { status: "PAID", page: 2 });

      const [calledUrl] = (mockedAxios.get as jest.Mock).mock.calls[0];
      expect(calledUrl).toContain("status=PAID");
      expect(calledUrl).toContain("page=2");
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
    it("should PATCH to the cancel endpoint", async () => {
      const mockResponse = {
        success: true,
        data: { pytuid: PYTUID, status: "CANCELLED" },
      };
      mockedAxios.patch.mockResolvedValue(mockResponse);

      const result = await paymentService.cancelPayment(CUID, PYTUID);

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${PYTUID}/cancel`,
        {},
        { formId: `cancel-payment-${PYTUID}` }
      );
      expect(result.success).toBe(true);
    });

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

    it("should POST with empty data for full refund", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });

      await paymentService.refundPayment(CUID, PYTUID, {});

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${PYTUID}/refund`,
        {},
        { formId: `refund-payment-${PYTUID}` }
      );
    });
  });

  // ── getPaymentStats ─────────────────────────────────────────────────────

  describe("getPaymentStats", () => {
    it("should GET stats for the given cuid", async () => {
      const mockResponse = {
        success: true,
        data: { collected: 350000, pending: 0 },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getPaymentStats(CUID);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `${BASE}/${CUID}/stats`,
        expect.objectContaining({ params: undefined })
      );
      expect(result.data.collected).toBe(350000);
    });
  });
});
