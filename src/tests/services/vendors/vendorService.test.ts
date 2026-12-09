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
  });

  describe("getVendorTeamMembers", () => {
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
  });

  describe("payout bank account (Nigerian clients)", () => {
    const body = { bankCode: "058", accountNumber: "0123456789" };
    const base = `/api/v1/vendors/${mockCuid}/vendor/${mockVuid}/payout_account`;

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
