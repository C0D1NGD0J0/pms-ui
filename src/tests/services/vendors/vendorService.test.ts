import axios from "@configs/axios";
import { vendorService } from "@services/vendors";
import {
  VendorStatsQueryParams as VendorQueryParams,
  IFilteredVendorsParams,
} from "@src/interfaces";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("VendorService", () => {
  const mockCuid = "client-123";
  const mockVuid = "vendor-456";

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("getVendorDetails", () => {
    it("should fetch vendor details successfully", async () => {
      const mockVendorData = {
        vuid: mockVuid,
        companyName: "ABC Plumbing",
        businessType: "plumbing",
        contactInfo: {
          email: "contact@abcplumbing.com",
          phone: "+1234567890",
        },
        status: "active",
      };

      const mockResponse = {
        data: {
          success: true,
          data: mockVendorData,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await vendorService.getVendorDetails(mockCuid, mockVuid);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}/${mockVuid}`,
        {}
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should throw error when fetching vendor details fails", async () => {
      const mockError = new Error("Not found");
      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        vendorService.getVendorDetails(mockCuid, mockVuid)
      ).rejects.toThrow("Not found");
      expect(console.error).toHaveBeenCalledWith(
        "Error fetching vendor details:",
        mockError
      );
    });
  });

  describe("getFilteredVendors", () => {
    it("should fetch vendors with no filters", async () => {
      const mockResponse = {
        data: {
          success: true,
          data: [],
          pagination: {
            page: 1,
            limit: 10,
            total: 0,
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await vendorService.getFilteredVendors(mockCuid);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}`,
        {}
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should fetch vendors with status filter", async () => {
      const params: IFilteredVendorsParams = {
        status: "active",
      };

      const mockResponse = {
        data: {
          success: true,
          data: [{ vuid: "vendor-1", status: "active" }],
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await vendorService.getFilteredVendors(mockCuid, params);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}?status=active`,
        {}
      );
    });

    it("should fetch vendors with all query params", async () => {
      const params: IFilteredVendorsParams = {
        status: "active",
        businessType: "plumbing",
        page: 2,
        limit: 20,
        sortBy: "companyName",
        sort: "asc",
      };

      const mockResponse = {
        data: {
          success: true,
          data: [],
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await vendorService.getFilteredVendors(mockCuid, params);

      const expectedUrl = `/api/v1/vendors/${mockCuid}?status=active&businessType=plumbing&page=2&limit=20&sortBy=companyName&sort=asc`;
      expect(mockedAxios.get).toHaveBeenCalledWith(expectedUrl, {});
    });

    it("should throw error when fetching filtered vendors fails", async () => {
      const mockError = new Error("API error");
      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        vendorService.getFilteredVendors(mockCuid, { status: "active" })
      ).rejects.toThrow("API error");
      expect(console.error).toHaveBeenCalledWith(
        "Error fetching filtered vendors:",
        mockError
      );
    });
  });

  describe("getClientVendors", () => {
    it("should fetch all client vendors successfully", async () => {
      const mockVendors = [
        { vuid: "vendor-1", companyName: "Vendor 1" },
        { vuid: "vendor-2", companyName: "Vendor 2" },
      ];

      const mockResponse = {
        data: {
          success: true,
          data: mockVendors,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await vendorService.getClientVendors(mockCuid);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}`,
        {}
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should throw error when fetching client vendors fails", async () => {
      const mockError = new Error("Network error");
      mockedAxios.get.mockRejectedValue(mockError);

      await expect(vendorService.getClientVendors(mockCuid)).rejects.toThrow(
        "Network error"
      );
      expect(console.error).toHaveBeenCalledWith(
        "Error fetching client vendors:",
        mockError
      );
    });
  });

  describe("getVendorStats", () => {
    it("should fetch vendor stats without status filter", async () => {
      const mockStats = {
        totalVendors: 50,
        activeVendors: 40,
        businessTypeDistribution: [
          { name: "Plumbing", value: 15, percentage: 30 },
          { name: "Electrical", value: 20, percentage: 40 },
          { name: "Landscaping", value: 15, percentage: 30 },
        ],
        servicesDistribution: [],
      };

      const mockResponse = {
        data: {
          success: true,
          data: mockStats,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await vendorService.getVendorStats(mockCuid);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}/vendors/stats`,
        {}
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should fetch vendor stats with status filter", async () => {
      const params = { status: "active" as const };

      const mockResponse = {
        data: {
          success: true,
          data: {
            totalVendors: 40,
            activeVendors: 40,
            businessTypeDistribution: [],
            servicesDistribution: [],
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await vendorService.getVendorStats(mockCuid, params);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}/vendors/stats?status=active`,
        {}
      );
    });
  });

  describe("getVendorTeamMembers", () => {
    it("should fetch team members without pagination", async () => {
      const mockTeamMembers = [
        { uid: "user-1", name: "John Doe", role: "technician" },
        { uid: "user-2", name: "Jane Smith", role: "supervisor" },
      ];

      const mockResponse = {
        data: {
          success: true,
          data: mockTeamMembers,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await vendorService.getVendorTeamMembers(
        mockCuid,
        mockVuid
      );

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}/${mockVuid}/team`
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should fetch team members with pagination params", async () => {
      const pagination: VendorQueryParams = {
        status: "active",
      } as any;

      const mockResponse = {
        data: {
          success: true,
          data: [],
          pagination: { page: 1, limit: 10, total: 0 },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await vendorService.getVendorTeamMembers(mockCuid, mockVuid, pagination);

      const expectedUrl = `/api/v1/vendors/${mockCuid}/${mockVuid}/team?status=active`;
      expect(mockedAxios.get).toHaveBeenCalledWith(expectedUrl);
    });

    it("should throw error when fetching team members fails", async () => {
      const mockError = new Error("Fetch error");
      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        vendorService.getVendorTeamMembers(mockCuid, mockVuid)
      ).rejects.toThrow("Fetch error");
      expect(console.error).toHaveBeenCalledWith(
        "Error fetching vendor team members:",
        mockError
      );
    });
  });

  describe("updateVendor", () => {
    it("should update vendor successfully", async () => {
      const updateData = {
        companyName: "Updated Vendor Name",
        contactInfo: {
          email: "updated@vendor.com",
          phone: "+9876543210",
        },
      };

      const mockResponse = {
        data: {
          success: true,
          message: "Vendor updated successfully",
          data: {
            vuid: mockVuid,
            ...updateData,
          },
        },
      };

      mockedAxios.patch.mockResolvedValue(mockResponse);

      const result = await vendorService.updateVendor(
        mockCuid,
        mockVuid,
        updateData
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}/vendor/${mockVuid}`,
        updateData,
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should throw error when update fails", async () => {
      const updateData = { companyName: "Test" };
      const mockError = new Error("Update failed");
      mockedAxios.patch.mockRejectedValue(mockError);

      await expect(
        vendorService.updateVendor(mockCuid, mockVuid, updateData)
      ).rejects.toThrow("Update failed");
      expect(console.error).toHaveBeenCalledWith(
        "Error updating vendor:",
        mockError
      );
    });

    it("should handle validation errors", async () => {
      const updateData = { companyName: "" };

      const validationError = {
        response: {
          status: 400,
          data: {
            message: "Validation failed",
            errors: {
              companyName: "Company name is required",
            },
          },
        },
      };

      mockedAxios.patch.mockRejectedValue(validationError);

      await expect(
        vendorService.updateVendor(mockCuid, mockVuid, updateData)
      ).rejects.toMatchObject(validationError);
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe("initiatePayoutOnboarding", () => {
    it("should call the initiate endpoint and return data", async () => {
      const mockResponse = { data: { success: true } };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await vendorService.initiatePayoutOnboarding(
        mockCuid,
        mockVuid
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}/vendor/${mockVuid}/payout_account/initiate`,
        {},
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should throw and log error on failure", async () => {
      const mockError = new Error("Network error");
      mockedAxios.post.mockRejectedValue(mockError);

      await expect(
        vendorService.initiatePayoutOnboarding(mockCuid, mockVuid)
      ).rejects.toThrow("Network error");
      expect(console.error).toHaveBeenCalledWith(
        "Error initiating payout onboarding:",
        mockError
      );
    });
  });

  describe("getPayoutOnboardingLink", () => {
    const returnUrl =
      "https://app.example.com/vendors/v1/payout-setup?status=onboarding_complete";
    const refreshUrl =
      "https://app.example.com/vendors/v1/payout-setup?status=refresh";

    it("should fetch the onboarding link with correct params", async () => {
      const mockResponse = {
        success: true,
        data: { url: "https://connect.stripe.com/setup/abc123" },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await vendorService.getPayoutOnboardingLink(
        mockCuid,
        mockVuid,
        returnUrl,
        refreshUrl
      );

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}/vendor/${mockVuid}/payout_account/link`,
        { returnUrl, refreshUrl }
      );
      expect(result).toEqual(mockResponse);
    });

    it("should throw and log error on failure", async () => {
      const mockError = new Error("Link generation failed");
      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        vendorService.getPayoutOnboardingLink(
          mockCuid,
          mockVuid,
          returnUrl,
          refreshUrl
        )
      ).rejects.toThrow("Link generation failed");
      expect(console.error).toHaveBeenCalledWith(
        "Error getting payout onboarding link:",
        mockError
      );
    });
  });

  describe("syncPayoutAccountStatus", () => {
    it("should call the sync endpoint and return account status", async () => {
      const mockResponse = {
        success: true,
        data: { isSetup: true, payoutsEnabled: true, chargesEnabled: true },
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await vendorService.syncPayoutAccountStatus(
        mockCuid,
        mockVuid
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}/vendor/${mockVuid}/payout_account/sync`,
        {},
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(result).toEqual(mockResponse);
    });

    it("should return isSetup: false when account is not yet configured", async () => {
      const mockResponse = {
        success: true,
        data: { isSetup: false, payoutsEnabled: false, chargesEnabled: false },
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await vendorService.syncPayoutAccountStatus(
        mockCuid,
        mockVuid
      );

      expect((result as typeof mockResponse).data.isSetup).toBe(false);
    });

    it("should throw and log error on failure", async () => {
      const mockError = new Error("Sync failed");
      mockedAxios.post.mockRejectedValue(mockError);

      await expect(
        vendorService.syncPayoutAccountStatus(mockCuid, mockVuid)
      ).rejects.toThrow("Sync failed");
      expect(console.error).toHaveBeenCalledWith(
        "Error syncing payout account status:",
        mockError
      );
    });
  });

  describe("getPayoutDashboardLink", () => {
    it("should call the dashboard endpoint and return the link", async () => {
      const mockResponse = {
        success: true,
        data: { url: "https://dashboard.stripe.com/express/acct_123" },
      };
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await vendorService.getPayoutDashboardLink(
        mockCuid,
        mockVuid
      );

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/vendors/${mockCuid}/vendor/${mockVuid}/payout_account/dashboard`
      );
      expect(result).toEqual(mockResponse);
    });

    it("should throw and log error on failure", async () => {
      const mockError = new Error("Dashboard link failed");
      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        vendorService.getPayoutDashboardLink(mockCuid, mockVuid)
      ).rejects.toThrow("Dashboard link failed");
      expect(console.error).toHaveBeenCalledWith(
        "Error getting payout dashboard link:",
        mockError
      );
    });
  });

  describe("payout bank account (Nigerian clients)", () => {
    const body = { bankCode: "058", accountNumber: "0123456789" };
    const base = `/api/v1/vendors/${mockCuid}/vendor/${mockVuid}/payout_account`;

    it("reads the payout setup, lists banks and checks an account", async () => {
      mockedAxios.get.mockResolvedValue({ success: true, data: {} } as any);
      mockedAxios.post.mockResolvedValue({ success: true, data: {} } as any);

      await vendorService.getPayoutAccount(mockCuid, mockVuid);
      await vendorService.listPayoutBanks(mockCuid, mockVuid);
      await vendorService.resolvePayoutBankAccount(mockCuid, mockVuid, body);

      expect(mockedAxios.get).toHaveBeenCalledWith(base);
      expect(mockedAxios.get).toHaveBeenCalledWith(`${base}/banks`);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${base}/banks/resolve`,
        body
      );
    });

    it("adds with POST and changes with PATCH, guarded against double submits", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} } as any);
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} } as any);

      await vendorService.addPayoutBankAccount(mockCuid, mockVuid, body);
      await vendorService.changePayoutBankAccount(mockCuid, mockVuid, body);

      expect(mockedAxios.post).toHaveBeenCalledWith(`${base}/bank`, body, {
        formId: `add-vendor-payout-bank-${mockVuid}`,
      });
      expect(mockedAxios.patch).toHaveBeenCalledWith(`${base}/bank`, body, {
        formId: `change-vendor-payout-bank-${mockVuid}`,
      });
    });
  });
});
