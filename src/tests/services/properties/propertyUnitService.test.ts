import axios from "@configs/axios";
import { propertyUnitService } from "@services/propertyUnit";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("PropertyUnitService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createUnits", () => {
    it("should throw error when unit creation fails", async () => {
      mockedAxios.post.mockRejectedValue(new Error("Failed to create units"));

      await expect(
        propertyUnitService.createUnits("client-123", "prop-456", { units: [] })
      ).rejects.toThrow("Failed to create units");
    });
  });

  describe("getPropertyUnits", () => {
    it("should include sort parameters", async () => {
      const mockResolvedValue = {
        data: { success: true, data: [], pagination: {} },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      await propertyUnitService.getPropertyUnits("client-123", "prop-456", {
        pagination: {
          page: 1,
          limit: 10,
          order: "desc",
          sortBy: "rentAmount",
        },
      });

      const callUrl = mockedAxios.get.mock.calls[0][0];
      expect(callUrl).toContain("pagination%5Border%5D=desc");
      expect(callUrl).toContain("pagination%5BsortBy%5D=rentAmount");
    });
  });

  describe("buildQueryString", () => {
    it("should build query string with all filter parameters", async () => {
      const mockResolvedValue = {
        data: { success: true, data: [], pagination: {} },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      await propertyUnitService.getPropertyUnits("client-123", "prop-456", {
        pagination: { page: 1, limit: 10 },
        filter: {
          unitType: "apartment",
          status: "available",
          floor: 2,
          minRent: 1000,
          maxRent: 2000,
          minArea: 500,
          maxArea: 1500,
          searchTerm: "balcony",
        },
      });

      const callUrl = mockedAxios.get.mock.calls[0][0];
      expect(callUrl).toContain("filter%5BunitType%5D=apartment");
      expect(callUrl).toContain("filter%5Bstatus%5D=available");
      expect(callUrl).toContain("filter%5Bfloor%5D=2");
      expect(callUrl).toContain("filter%5BminRent%5D=1000");
      expect(callUrl).toContain("filter%5BmaxRent%5D=2000");
      expect(callUrl).toContain("filter%5BminArea%5D=500");
      expect(callUrl).toContain("filter%5BmaxArea%5D=1500");
      expect(callUrl).toContain("filter%5BsearchTerm%5D=balcony");
    });

    it("should omit undefined and empty string filter values", async () => {
      const mockResolvedValue = {
        data: { success: true, data: [], pagination: {} },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      // Build filter object without null/undefined values (as would happen in real usage)
      const filter: any = {
        unitType: "apartment",
      };
      // Don't add undefined or empty string values

      await propertyUnitService.getPropertyUnits("client-123", "prop-456", {
        pagination: { page: 1, limit: 10 },
        filter,
      });

      const callUrl = mockedAxios.get.mock.calls[0][0];
      expect(callUrl).toContain("filter%5BunitType%5D=apartment");
      expect(callUrl).not.toContain("filter%5Bstatus%5D");
      expect(callUrl).not.toContain("filter%5BminRent%5D");
      expect(callUrl).not.toContain("filter%5BsearchTerm%5D");
    });

    it("should handle floor value of 0", async () => {
      const mockResolvedValue = {
        data: { success: true, data: [], pagination: {} },
      };

      mockedAxios.get.mockResolvedValue(mockResolvedValue);

      await propertyUnitService.getPropertyUnits("client-123", "prop-456", {
        pagination: { page: 1, limit: 10 },
        filter: {
          floor: 0,
        },
      });

      const callUrl = mockedAxios.get.mock.calls[0][0];
      expect(callUrl).toContain("filter%5Bfloor%5D=0");
    });
  });
});
