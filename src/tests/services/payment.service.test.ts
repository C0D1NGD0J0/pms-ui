import { axiosAuth } from "@configs/axios";
import { paymentService } from "@services/payment";

jest.mock("@configs/axios");

const mockAxiosAuth = axiosAuth as jest.Mocked<typeof axiosAuth>;

describe("Payment Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createConnectAccount", () => {
    it("should create a connect account successfully", async () => {
      const mockResponse = {
        success: true,
        data: {
          accountId: "acct_123456",
          message: "Connect account created successfully",
        },
      };

      mockAxiosAuth.post.mockResolvedValue(mockResponse);

      const result = await paymentService.createConnectAccount("test-cuid", {
        email: "test@example.com",
        country: "US",
        businessType: "company",
      });

      expect(mockAxiosAuth.post).toHaveBeenCalledWith(
        "/subscriptions/test-cuid/payment/connect-account",
        {
          email: "test@example.com",
          country: "US",
          businessType: "company",
        }
      );

      expect(result).toEqual(mockResponse);
    });

    it("should handle individual business type", async () => {
      const mockResponse = {
        success: true,
        data: {
          accountId: "acct_789",
          message: "Connect account created successfully",
        },
      };

      mockAxiosAuth.post.mockResolvedValue(mockResponse);

      await paymentService.createConnectAccount("test-cuid", {
        email: "individual@example.com",
        country: "US",
        businessType: "individual",
      });

      expect(mockAxiosAuth.post).toHaveBeenCalledWith(
        "/subscriptions/test-cuid/payment/connect-account",
        {
          email: "individual@example.com",
          country: "US",
          businessType: "individual",
        }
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

      mockAxiosAuth.post.mockRejectedValue(mockError);

      await expect(
        paymentService.createConnectAccount("test-cuid", {
          email: "test@example.com",
          country: "US",
          businessType: "company",
        })
      ).rejects.toEqual(mockError);
    });
  });

  describe("getOnboardingLink", () => {
    it("should get onboarding link successfully", async () => {
      const mockResponse = {
        success: true,
        data: {
          url: "https://connect.stripe.com/setup/s/123456",
        },
      };

      mockAxiosAuth.post.mockResolvedValue(mockResponse);

      const result = await paymentService.getOnboardingLink("test-cuid");

      expect(mockAxiosAuth.post).toHaveBeenCalledWith(
        "/subscriptions/test-cuid/payment/onboarding-link"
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

      mockAxiosAuth.post.mockRejectedValue(mockError);

      await expect(
        paymentService.getOnboardingLink("test-cuid")
      ).rejects.toEqual(mockError);
    });

    it("should work with different cuids", async () => {
      const mockResponse = {
        success: true,
        data: {
          url: "https://connect.stripe.com/setup/s/different",
        },
      };

      mockAxiosAuth.post.mockResolvedValue(mockResponse);

      await paymentService.getOnboardingLink("different-cuid");

      expect(mockAxiosAuth.post).toHaveBeenCalledWith(
        "/subscriptions/different-cuid/payment/onboarding-link"
      );
    });
  });

  describe("getDashboardLink", () => {
    it("should get dashboard link successfully", async () => {
      const mockResponse = {
        success: true,
        data: {
          url: "https://connect.stripe.com/express/acct_123456",
        },
      };

      mockAxiosAuth.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getDashboardLink("test-cuid");

      expect(mockAxiosAuth.get).toHaveBeenCalledWith(
        "/subscriptions/test-cuid/payment/dashboard-link"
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

      mockAxiosAuth.get.mockRejectedValue(mockError);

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

      mockAxiosAuth.get.mockRejectedValue(mockError);

      await expect(
        paymentService.getDashboardLink("test-cuid")
      ).rejects.toEqual(mockError);
    });
  });

  describe("createRentPayment", () => {
    it("should create a rent payment successfully", async () => {
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_123",
          status: "pending",
          baseAmount: 150000,
        },
      };

      mockAxiosAuth.post.mockResolvedValue(mockResponse);

      const paymentData = {
        luid: "lease_123",
        tenant: "tenant_123",
        paymentType: "rent",
        dueDate: "2024-02-01T00:00:00.000Z",
        period: { month: 2, year: 2024 },
      };

      const result = await paymentService.createRentPayment(
        "test-cuid",
        paymentData
      );

      expect(mockAxiosAuth.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid",
        paymentData,
        {}
      );

      expect(result).toEqual(mockResponse);
    });

    it("should create payment with optional daysLate", async () => {
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_456",
          status: "pending",
          baseAmount: 150000,
          lateFee: 5000,
        },
      };

      mockAxiosAuth.post.mockResolvedValue(mockResponse);

      const paymentData = {
        luid: "lease_123",
        tenant: "tenant_123",
        paymentType: "rent",
        dueDate: "2024-02-01T00:00:00.000Z",
        period: { month: 2, year: 2024 },
        daysLate: 5,
      };

      await paymentService.createRentPayment("test-cuid", paymentData);

      expect(mockAxiosAuth.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid",
        paymentData,
        {}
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

      mockAxiosAuth.post.mockRejectedValue(mockError);

      await expect(
        paymentService.createRentPayment("test-cuid", {
          luid: "invalid_lease",
          tenant: "tenant_123",
          paymentType: "rent",
          dueDate: "2024-02-01T00:00:00.000Z",
        })
      ).rejects.toEqual(mockError);
    });
  });

  describe("recordManualPayment", () => {
    it("should record manual payment successfully", async () => {
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_manual_123",
          status: "paid",
          baseAmount: 150000,
          paymentMethod: "cash",
        },
      };

      mockAxiosAuth.post.mockResolvedValue(mockResponse);

      const formData = new FormData();
      formData.append("leaseId", "lease_123");
      formData.append("tenantId", "tenant_123");
      formData.append("paymentType", "rent");
      formData.append("paymentMethod", "cash");
      formData.append("amount", "150000");
      formData.append("paidAt", "2024-02-01T00:00:00.000Z");

      const result = await paymentService.recordManualPayment(
        "test-cuid",
        formData
      );

      expect(mockAxiosAuth.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/manual_entry",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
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

      mockAxiosAuth.post.mockResolvedValue(mockResponse);

      const formData = new FormData();
      formData.append("leaseId", "lease_123");
      formData.append("tenantId", "tenant_123");
      formData.append("paymentType", "rent");
      formData.append("paymentMethod", "check");
      formData.append("amount", "150000");
      formData.append("paidAt", "2024-02-01T00:00:00.000Z");
      formData.append("receipt.file", new Blob(["test"]), "receipt.pdf");

      await paymentService.recordManualPayment("test-cuid", formData);

      expect(mockAxiosAuth.post).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/manual_entry",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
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

      mockAxiosAuth.post.mockRejectedValue(mockError);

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
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_123",
          status: "paid",
          baseAmount: 150000,
        },
      };

      mockAxiosAuth.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getPaymentByUid(
        "test-cuid",
        "pyt_123"
      );

      expect(mockAxiosAuth.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/pyt_123",
        {}
      );

      expect(result).toEqual(mockResponse);
    });
  });

  describe("listPayments", () => {
    it("should list payments with filters", async () => {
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

      mockAxiosAuth.get.mockResolvedValue(mockResponse);

      const result = await paymentService.listPayments("test-cuid", {
        status: "paid",
        page: 1,
        limit: 10,
      });

      expect(mockAxiosAuth.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid?status=paid&page=1&limit=10",
        {}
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

      mockAxiosAuth.get.mockResolvedValue(mockResponse);

      await paymentService.listPayments("test-cuid");

      expect(mockAxiosAuth.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid",
        {}
      );
    });
  });

  describe("cancelPayment", () => {
    it("should cancel payment successfully", async () => {
      const mockResponse = {
        success: true,
        data: {
          pytuid: "pyt_123",
          status: "cancelled",
        },
      };

      mockAxiosAuth.patch.mockResolvedValue(mockResponse);

      const result = await paymentService.cancelPayment(
        "test-cuid",
        "pyt_123"
      );

      expect(mockAxiosAuth.patch).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/pyt_123/cancel",
        {},
        {}
      );

      expect(result).toEqual(mockResponse);
    });
  });

  describe("getPaymentStats", () => {
    it("should get payment stats successfully", async () => {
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

      mockAxiosAuth.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getPaymentStats("test-cuid");

      expect(mockAxiosAuth.get).toHaveBeenCalledWith(
        "/api/v1/payments/test-cuid/stats",
        {}
      );

      expect(result).toEqual(mockResponse);
    });
  });

  describe("Error handling", () => {
    it("should handle network errors", async () => {
      const networkError = new Error("Network Error");
      mockAxiosAuth.post.mockRejectedValue(networkError);

      await expect(
        paymentService.createConnectAccount("test-cuid", {
          email: "test@example.com",
          country: "US",
          businessType: "company",
        })
      ).rejects.toThrow("Network Error");
    });

    it("should handle timeout errors", async () => {
      const timeoutError = {
        code: "ECONNABORTED",
        message: "timeout of 10000ms exceeded",
      };
      mockAxiosAuth.post.mockRejectedValue(timeoutError);

      await expect(
        paymentService.getOnboardingLink("test-cuid")
      ).rejects.toEqual(timeoutError);
    });
  });
});
