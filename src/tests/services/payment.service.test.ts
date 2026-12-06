import axios from "@configs/axios";
import { paymentService } from "@services/payment";

jest.mock("@configs/axios");
jest.mock("@utils/helpers", () => ({
  ...jest.requireActual("@utils/helpers"),
  getPaymentProcessorUrls: jest.fn(() => ({
    kycReturnUrl:
      "https://example.com/client/test-cuid/account_settings/payment/success",
    refreshUrl:
      "https://example.com/client/test-cuid/account_settings/payment/refresh",
    accountUpdateReturnUrl:
      "https://example.com/client/test-cuid/account_settings?activeTab=payment",
  })),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("Payment Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createConnectAccount", () => {
    it("should create a connect account successfully", async () => {
      // Service returns `result` directly.
      const mockResponse = {
        success: true,
        data: {
          accountId: "acct_123456",
          chargesEnabled: false,
          payoutsEnabled: false,
          detailsSubmitted: false,
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await paymentService.createConnectAccount("test-cuid", {
        email: "test@example.com",
        country: "US",
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account",
        {
          email: "test@example.com",
          country: "US",
        },
        { formId: "create-connect-account" }
      );

      expect(result).toEqual(mockResponse);
    });

    it("should handle individual business type", async () => {
      const mockResponse = {
        success: true,
        data: {
          accountId: "acct_789",
          chargesEnabled: false,
          payoutsEnabled: false,
          detailsSubmitted: false,
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      await paymentService.createConnectAccount("test-cuid", {
        email: "individual@example.com",
        country: "US",
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account",
        {
          email: "individual@example.com",
          country: "US",
        },
        { formId: "create-connect-account" }
      );
    });

    it("should throw error when account creation fails", async () => {
      const mockError = {
        response: {
          data: {
            success: false,
            message: "Failed to create account",
          },
        },
      };

      mockedAxios.post.mockRejectedValue(mockError);

      await expect(
        paymentService.createConnectAccount("test-cuid", {
          email: "test@example.com",
          country: "US",
        })
      ).rejects.toEqual(mockError);
    });
  });

  describe("getOnboardingLink", () => {
    it("should get onboarding link successfully", async () => {
      // Service uses axios.get (not post) and passes params.
      const mockResponse = {
        success: true,
        data: {
          url: "https://connect.stripe.com/setup/s/123456",
          expiresAt: 1700000000,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getOnboardingLink("test-cuid");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account/onboard",
        expect.objectContaining({
          returnUrl: expect.any(String),
          refreshUrl: expect.any(String),
        })
      );

      expect(result).toEqual(mockResponse);
    });

    it("should handle onboarding link error", async () => {
      const mockError = {
        response: {
          data: {
            success: false,
            message: "Account not found",
          },
        },
      };

      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        paymentService.getOnboardingLink("test-cuid")
      ).rejects.toEqual(mockError);
    });

    it("should work with different cuids", async () => {
      const mockResponse = {
        success: true,
        data: {
          url: "https://connect.stripe.com/setup/s/different",
          expiresAt: 1700000000,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await paymentService.getOnboardingLink("different-cuid");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/different-cuid/payout-account/onboard",
        expect.any(Object)
      );
    });
  });

  describe("getDashboardLink", () => {
    it("should get dashboard link successfully", async () => {
      // Service returns `result` directly.
      const mockResponse = {
        success: true,
        data: {
          url: "https://connect.stripe.com/express/acct_123456",
          expiresAt: 1700000000,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getDashboardLink("test-cuid");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account/dashboard"
      );

      expect(result).toEqual(mockResponse);
    });

    it("should handle dashboard link error", async () => {
      const mockError = {
        response: {
          data: {
            success: false,
            message: "Dashboard access denied",
          },
        },
      };

      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        paymentService.getDashboardLink("test-cuid")
      ).rejects.toEqual(mockError);
    });

    it("should handle unauthorized access", async () => {
      const mockError = {
        response: {
          status: 403,
          data: {
            success: false,
            message: "Forbidden",
          },
        },
      };

      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        paymentService.getDashboardLink("test-cuid")
      ).rejects.toEqual(mockError);
    });
  });

  describe("createRentPayment", () => {
    it("should create a rent payment successfully", async () => {
      // Service returns `result` directly.
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_123",
          status: "pending",
          baseAmount: 150000,
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const paymentData = {
        leaseId: "lease_123",
        tenantUid: "tenant_123",
        paymentType: "rent",
        dueDate: "2024-02-01T00:00:00.000Z",
      };

      const result = await paymentService.createRentPayment(
        "test-cuid",
        paymentData
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid",
        paymentData,
        { formId: "create-payment" }
      );

      expect(result).toEqual(mockResponse);
    });

    it("should create payment with optional fields", async () => {
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_456",
          status: "pending",
          baseAmount: 150000,
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const paymentData = {
        leaseId: "lease_123",
        tenantUid: "tenant_123",
        paymentType: "rent",
        dueDate: "2024-02-01T00:00:00.000Z",
        notes: "On-time payment",
      };

      await paymentService.createRentPayment("test-cuid", paymentData);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid",
        paymentData,
        { formId: "create-payment" }
      );
    });

    it("should handle payment creation error", async () => {
      const mockError = {
        response: {
          data: {
            success: false,
            message: "Lease not found",
          },
        },
      };

      mockedAxios.post.mockRejectedValue(mockError);

      await expect(
        paymentService.createRentPayment("test-cuid", {
          leaseId: "invalid_lease",
          tenantUid: "tenant_123",
          paymentType: "rent",
        })
      ).rejects.toEqual(mockError);
    });
  });

  describe("submitPaymentProof", () => {
    it("posts the receipt and details as multipart to the proof route", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });
      const formData = new FormData();

      await paymentService.submitPaymentProof("test-cuid", "PYT1", formData);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/PYT1/proof",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          formId: "payment-proof-PYT1",
        }
      );
    });
  });

  describe("reviewPayment", () => {
    it("sends the approve / reject decision with the notes", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await paymentService.reviewPayment("test-cuid", "PYT1", {
        decision: "reject",
        notes: "Not on our statement",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/PYT1/review",
        { decision: "reject", notes: "Not on our statement" },
        { formId: "review-payment-PYT1" }
      );
    });
  });

  describe("recordManualPayment", () => {
    it("should record manual payment successfully", async () => {
      // Service returns `result` directly, passes hardcoded multipart/form-data header.
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_manual_123",
          status: "paid",
          baseAmount: 150000,
          paymentMethod: "cash",
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const formData = new FormData();
      formData.append("leaseId", "lease_123");
      formData.append("tenantUid", "tenant_123");
      formData.append("paymentType", "rent");
      formData.append("paymentMethod", "cash");
      formData.append("amount", "150000");
      formData.append("paidAt", "2024-02-01T00:00:00.000Z");

      const result = await paymentService.recordManualPayment(
        "test-cuid",
        formData
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/manual_entry",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          formId: "record-manual-payment",
        }
      );

      expect(result).toEqual(mockResponse);
    });

    it("should record payment with receipt file", async () => {
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_manual_456",
          status: "paid",
          receipt: {
            url: "https://example.com/receipt.pdf",
            filename: "receipt.pdf",
          },
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const formData = new FormData();
      formData.append("leaseId", "lease_123");
      formData.append("tenantUid", "tenant_123");
      formData.append("paymentType", "rent");
      formData.append("paymentMethod", "check");
      formData.append("amount", "150000");
      formData.append("paidAt", "2024-02-01T00:00:00.000Z");
      formData.append("receipt.file", new Blob(["test"]), "receipt.pdf");

      await paymentService.recordManualPayment("test-cuid", formData);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/manual_entry",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          formId: "record-manual-payment",
        }
      );
    });

    it("should handle manual payment error", async () => {
      const mockError = {
        response: {
          data: {
            success: false,
            message: "Invalid payment amount",
          },
        },
      };

      mockedAxios.post.mockRejectedValue(mockError);

      const formData = new FormData();
      formData.append("leaseId", "lease_123");
      formData.append("amount", "0");

      await expect(
        paymentService.recordManualPayment("test-cuid", formData)
      ).rejects.toEqual(mockError);
    });
  });

  describe("getPaymentByUid", () => {
    it("should get payment by uid successfully", async () => {
      // Service returns `result` directly. axios.get called with (url, this.axiosConfig = {}).
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_123",
          status: "paid",
          baseAmount: 150000,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getPaymentByUid(
        "test-cuid",
        "pyt_123"
      );

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/pyt_123"
      );

      expect(result).toEqual(mockResponse);
    });
  });

  describe("listPayments", () => {
    it("should list payments with filters", async () => {
      // Service returns `result` directly. axios.get called with (url, this.axiosConfig = {}).
      const mockResponse = {
        success: true,
        data: {
          payments: [
            { pytuid: "pyt_1", status: "paid" },
            { pytuid: "pyt_2", status: "pending" },
          ],
          pagination: {
            total: 2,
            page: 1,
            limit: 10,
            pages: 1,
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.listPayments("test-cuid", {
        status: "paid",
        page: 1,
        limit: 10,
      });

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid?status=paid&page=1&limit=10"
      );

      expect(result).toEqual(mockResponse);
    });

    it("should list payments without filters", async () => {
      const mockResponse = {
        success: true,
        data: {
          payments: [],
          pagination: {
            total: 0,
            page: 1,
            limit: 10,
            pages: 0,
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await paymentService.listPayments("test-cuid");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid"
      );
    });
  });

  describe("cancelPayment", () => {
    it("should cancel payment successfully", async () => {
      // Service returns `result` directly. axios.patch called with (url, {}, this.axiosConfig = {}).
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_123",
          status: "cancelled",
        },
      };

      mockedAxios.patch.mockResolvedValue(mockResponse);

      const result = await paymentService.cancelPayment("test-cuid", "pyt_123");

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/pyt_123/cancel",
        {},
        { formId: "cancel-payment-pyt_123" }
      );

      expect(result).toEqual(mockResponse);
    });
  });

  describe("getPaymentStats", () => {
    it("should get payment stats successfully", async () => {
      // Service returns `result` directly. axios.get called with (url, this.axiosConfig = {}).
      const mockResponse = {
        success: true,
        data: {
          expectedRevenue: 300000,
          collected: 150000,
          pending: 100000,
          overdue: 50000,
          collectionRate: 50,
          currency: "USD",
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getPaymentStats("test-cuid");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/stats",
        undefined
      );

      expect(result).toEqual(mockResponse);
    });
  });

  describe("getPayoutSchedule", () => {
    it("should get payout schedule successfully", async () => {
      const mockResponse = {
        success: true,
        data: {
          interval: "weekly",
          weeklyAnchor: "monday",
          delayDays: 2,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getPayoutSchedule("test-cuid");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account/schedule"
      );
      expect(result).toEqual(mockResponse);
    });

    it("should handle error when no Connect account exists", async () => {
      const mockError = {
        response: {
          status: 404,
          data: { success: false, message: "No Connect account found" },
        },
      };

      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        paymentService.getPayoutSchedule("test-cuid")
      ).rejects.toEqual(mockError);
    });
  });

  describe("updatePayoutSchedule", () => {
    it("should update schedule to weekly with anchor", async () => {
      const mockResponse = {
        success: true,
        data: null,
        message: "Payout schedule updated successfully",
      };

      mockedAxios.patch.mockResolvedValue(mockResponse);

      const result = await paymentService.updatePayoutSchedule("test-cuid", {
        interval: "weekly",
        weeklyAnchor: "friday",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account/schedule",
        { interval: "weekly", weeklyAnchor: "friday" },
        { formId: "update-payout-schedule" }
      );
      expect(result).toEqual(mockResponse);
    });

    it("requests an instant payout with no amount (the server decides it)", async () => {
      const mockResponse = {
        success: true,
        data: { payoutId: "po_1", amount: 97500, fee: 2500, currency: "usd" },
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await paymentService.requestInstantPayout("test-cuid");

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account/instant-payout",
        {},
        { formId: "instant-payout-test-cuid" }
      );
      expect(result).toEqual(mockResponse);
    });

    it("should throw when payouts are not enabled", async () => {
      const mockError = {
        response: {
          status: 400,
          data: { success: false, message: "Payouts are not enabled" },
        },
      };

      mockedAxios.patch.mockRejectedValue(mockError);

      await expect(
        paymentService.updatePayoutSchedule("test-cuid", {
          interval: "weekly",
          weeklyAnchor: "monday",
        })
      ).rejects.toEqual(mockError);
    });
  });

  describe("Error handling", () => {
    it("should handle network errors", async () => {
      const networkError = new Error("Network Error");
      mockedAxios.post.mockRejectedValue(networkError);

      await expect(
        paymentService.createConnectAccount("test-cuid", {
          email: "test@example.com",
          country: "US",
        })
      ).rejects.toThrow("Network Error");
    });

    it("should handle timeout errors", async () => {
      const timeoutError = {
        code: "ECONNABORTED",
        message: "timeout of 10000ms exceeded",
      };
      mockedAxios.get.mockRejectedValue(timeoutError);

      await expect(
        paymentService.getOnboardingLink("test-cuid")
      ).rejects.toEqual(timeoutError);
    });
  });

  describe("getReceipt", () => {
    it("returns the signed link when the receipt is ready", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { status: "ready", url: "https://s3/signed" },
      });

      const result = await paymentService.getReceipt("CUID1", "PYT1");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/CUID1/PYT1/receipt"
      );
      expect(result).toEqual({ status: "ready", url: "https://s3/signed" });
    });

    it("reports a queued receipt", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { status: "queued" },
      });

      expect(await paymentService.getReceipt("CUID1", "PYT1")).toEqual({
        status: "queued",
      });
    });
  });

  describe("payout bank account (Nigerian accounts)", () => {
    const body = { bankCode: "058", accountNumber: "0123456789" };

    it("reads which payout setup the account uses", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { provider: "paystack", account: null },
      });

      const result = await paymentService.getPayoutAccount("test-cuid");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account"
      );
      expect(result.data.provider).toBe("paystack");
    });

    it("lists banks and checks an account", async () => {
      mockedAxios.get.mockResolvedValue({ success: true, data: [] });
      mockedAxios.post.mockResolvedValue({
        success: true,
        data: { accountName: "ADEBAYO TOLU" },
      });

      await paymentService.listPayoutBanks("test-cuid");
      await paymentService.resolvePayoutBankAccount("test-cuid", body);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account/banks"
      );
      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account/banks/resolve",
        body
      );
    });

    it("adds with POST and changes with PATCH, each guarded against double submits", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await paymentService.addPayoutBankAccount("test-cuid", body);
      await paymentService.changePayoutBankAccount("test-cuid", body);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account/bank",
        body,
        { formId: "add-payout-bank-account" }
      );
      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/payout-account/bank",
        body,
        { formId: "change-payout-bank-account" }
      );
    });
  });

  describe("confirmCardCheckout", () => {
    it("confirms the returned checkout reference for that charge", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { status: "paid" },
      });

      const result = await paymentService.confirmCardCheckout(
        "C1",
        "PYT1",
        "psk-abc"
      );

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/payments/C1/PYT1/card-checkout/confirm",
        { reference: "psk-abc" }
      );
      expect(result.data.status).toBe("paid");
    });
  });
});
