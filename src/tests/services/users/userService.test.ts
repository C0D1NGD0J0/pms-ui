import axios from "@configs/axios";
import { userService } from "@services/users";

jest.mock("@configs/axios");
jest.mock("@utils/formDataTransformer", () => ({
  prepareRequestData: jest.fn((data) => ({
    data,
    headers: { "Content-Type": "application/json" },
  })),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("UserService", () => {
  const mockCuid = "client-123";
  const mockUid = "user-456";

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("getUserEmployeeDetails", () => {
    it("should throw error when fetching user details fails", async () => {
      const mockError = new Error("Network error");
      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        userService.getUserEmployeeDetails(mockCuid, mockUid)
      ).rejects.toThrow("Network error");
      expect(console.error).toHaveBeenCalledWith(
        "Error fetching user details:",
        mockError
      );
    });
  });

  describe("getFilteredUsers", () => {
    it("should fetch filtered users with multiple roles", async () => {
      const params = {
        filter: {
          role: ["admin", "manager", "staff"],
          search: "john",
        },
      };

      const mockResponse = {
        data: {
          success: true,
          data: [],
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await userService.getFilteredUsers(mockCuid, params);

      // Role array is joined with comma in the service
      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/filtered-users?filter%5Brole%5D=admin%2Cmanager%2Cstaff&filter%5Bsearch%5D=john`,
        {}
      );
    });

    it("should fetch filtered users with all query params", async () => {
      const params = {
        filter: {
          role: ["staff"],
          department: "maintenance",
          status: "active",
          search: "test",
        },
        pagination: {
          page: 2,
          limit: 20,
          sortBy: "firstName",
          order: "asc" as const,
        },
      };

      const mockResponse = {
        data: {
          success: true,
          data: [],
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await userService.getFilteredUsers(mockCuid, params);

      // Check the call was made with all the expected params (order may vary)
      const callUrl = mockedAxios.get.mock.calls[0][0];
      expect(callUrl).toContain(`/api/v1/users/${mockCuid}/filtered-users?`);
      expect(callUrl).toContain("filter%5Brole%5D=staff");
      expect(callUrl).toContain("filter%5Bdepartment%5D=maintenance");
      expect(callUrl).toContain("filter%5Bstatus%5D=active");
      expect(callUrl).toContain("filter%5Bsearch%5D=test");
      expect(callUrl).toContain("pagination%5Bpage%5D=2");
      expect(callUrl).toContain("pagination%5Blimit%5D=20");
      expect(callUrl).toContain("pagination%5BsortBy%5D=firstName");
      expect(callUrl).toContain("pagination%5Border%5D=asc");
    });
  });

  describe("getUserStats", () => {
    it("should fetch user stats with role array", async () => {
      const params = {
        filter: {
          role: ["admin", "manager"],
        },
      };

      const mockResponse = {
        data: {
          success: true,
          data: { total: 10 },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await userService.getUserStats(mockCuid, params);

      // Role array is joined with comma
      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/users/stats?filter%5Brole%5D=admin%2Cmanager`,
        {}
      );
    });
  });

  describe("getTenants", () => {
    it("should fetch tenants with filtering params", async () => {
      const params = {
        status: "active" as const,
        search: "test",
        page: 1,
        limit: 20,
        sortBy: "firstName",
        sort: "desc" as const,
      };

      const mockResponse = {
        data: {
          success: true,
          data: [{ uid: "tenant-1", firstName: "Test" }],
          pagination: { page: 1, limit: 20, total: 1 },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await userService.getTenants(mockCuid, params);

      const expectedUrl = `/api/v1/users/${mockCuid}/filtered-tenants?status=active&filter%5Bsearch%5D=test&page=1&limit=20&sortBy=firstName&sort=desc`;
      expect(mockedAxios.get).toHaveBeenCalledWith(expectedUrl, {});
      expect(result).toEqual(mockResponse.data);
    });
  });

  describe("getClientTenantDetails", () => {
    it("should fetch tenant details with includes", async () => {
      const includes = ["profile", "leaseInfo", "paymentHistory"];
      const mockResponse = {
        data: { success: true, data: {} },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await userService.getClientTenantDetails(mockCuid, mockUid, includes);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/tenants/${mockUid}/details?include=profile%2CleaseInfo%2CpaymentHistory`,
        {}
      );
    });
  });
});
