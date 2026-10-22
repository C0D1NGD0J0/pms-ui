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
    it("should fetch user employee details successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          data: {
            uid: mockUid,
            firstName: "John",
            lastName: "Doe",
            email: "john@example.com",
            role: "staff",
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await userService.getUserEmployeeDetails(
        mockCuid,
        mockUid
      );

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/${mockUid}`,
        {}
      );
      expect(result).toEqual(mockResponse.data);
    });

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
    it("should fetch filtered users with no params", async () => {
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

      const result = await userService.getFilteredUsers(mockCuid);

      // When called with no params, the service still adds filter[role]= to URL
      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/filtered-users?filter%5Brole%5D=`,
        {}
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should fetch filtered users with single role", async () => {
      const params = {
        filter: {
          role: ["admin"],
          status: "active",
        },
      };

      const mockResponse = {
        data: {
          success: true,
          data: [{ uid: "user-1", role: "admin" }],
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await userService.getFilteredUsers(mockCuid, params);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/filtered-users?filter%5Brole%5D=admin&filter%5Bstatus%5D=active`,
        {}
      );
    });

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

    it("should throw error when fetching filtered users fails", async () => {
      const mockError = new Error("API error");
      mockedAxios.get.mockRejectedValue(mockError);

      await expect(
        userService.getFilteredUsers(mockCuid, { filter: { role: ["admin"] } })
      ).rejects.toThrow("API error");
      expect(console.error).toHaveBeenCalledWith(
        "Error fetching filtered users:",
        mockError
      );
    });
  });

  describe("getUserStats", () => {
    it("should fetch user stats with no role", async () => {
      const mockResponse = {
        data: {
          success: true,
          data: {
            total: 100,
            active: 80,
            inactive: 20,
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await userService.getUserStats(mockCuid);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/users/stats`,
        {}
      );
      expect(result).toEqual(mockResponse.data);
    });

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

  describe("getClientPropertyManagers", () => {
    it("should fetch property managers with all params", async () => {
      const params = {
        role: "manager" as const,
        department: "operations" as const,
        search: "john",
        page: 1,
        limit: 10,
      };

      const mockResponse = {
        data: {
          success: true,
          data: [{ uid: "user-1", firstName: "John", role: "manager" }],
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await userService.getClientPropertyManagers(mockCuid, params);

      const expectedUrl = `/api/v1/users/${mockCuid}/assignable-users?role=manager&department=operations&search=john&page=1&limit=10`;
      expect(mockedAxios.get).toHaveBeenCalledWith(expectedUrl, {});
    });
  });

  describe("getProfileDetails", () => {
    it("should fetch profile details with uid", async () => {
      const mockResponse = {
        data: {
          success: true,
          data: {
            uid: mockUid,
            profile: { firstName: "John" },
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await userService.getProfileDetails(mockCuid, mockUid);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/profile?uid=${mockUid}`,
        {}
      );
    });

    it("should fetch profile details without uid", async () => {
      const mockResponse = {
        data: { success: true, data: {} },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await userService.getProfileDetails(mockCuid, undefined);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/profile`,
        {}
      );
    });
  });

  describe("updateUserProfile", () => {
    it("returns the saved profile from the response body", async () => {
      const updateData = {
        firstName: "Jane",
        lastName: "Doe",
        email: "jane@example.com",
      };

      // The axios wrapper resolves with the response body
      const mockResponse = {
        success: true,
        data: {
          ...updateData,
          uid: mockUid,
          personalInfo: { avatar: { url: "https://s3/jane.png" } },
        },
      };

      mockedAxios.patch.mockResolvedValue(mockResponse);

      const result = await userService.updateUserProfile(
        mockCuid,
        mockUid,
        updateData
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/profile?uid=${mockUid}`,
        updateData,
        expect.objectContaining({
          formId: expect.any(String),
          headers: { "Content-Type": "application/json" },
        })
      );
      expect(result).toEqual(mockResponse.data);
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
    it("should fetch tenant details without includes", async () => {
      const mockResponse = {
        data: {
          success: true,
          data: {
            uid: mockUid,
            tenantInfo: {},
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await userService.getClientTenantDetails(mockCuid, mockUid);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/tenants/${mockUid}/details`,
        {}
      );
    });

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

  describe("updateTenant", () => {
    it("should update tenant successfully", async () => {
      const updateData = {
        personalInfo: { firstName: "Updated", lastName: "Name" },
        tenantInfo: {},
      };

      const mockResponse = {
        data: {
          success: true,
          message: "Tenant updated",
        },
      };

      mockedAxios.patch.mockResolvedValue(mockResponse);

      const result = await userService.updateTenant(
        mockCuid,
        mockUid,
        updateData
      );

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/tenants/${mockUid}`,
        updateData,
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should throw error when update fails", async () => {
      const mockError = new Error("Update failed");
      mockedAxios.patch.mockRejectedValue(mockError);

      await expect(
        userService.updateTenant(mockCuid, mockUid, {})
      ).rejects.toThrow("Update failed");
      expect(console.error).toHaveBeenCalledWith(
        "Error updating tenant:",
        mockError
      );
    });
  });

  describe("deactivateTenant", () => {
    it("should deactivate tenant successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "Tenant deactivated",
        },
      };

      mockedAxios.delete.mockResolvedValue(mockResponse);

      const result = await userService.deactivateTenant(mockCuid, mockUid);

      expect(mockedAxios.delete).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/tenants/${mockUid}`,
        undefined,
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should throw error when deactivation fails", async () => {
      const mockError = new Error("Deactivation failed");
      mockedAxios.delete.mockRejectedValue(mockError);

      await expect(
        userService.deactivateTenant(mockCuid, mockUid)
      ).rejects.toThrow("Deactivation failed");
      expect(console.error).toHaveBeenCalledWith(
        "Error deactivating tenant:",
        mockError
      );
    });
  });

  describe("removeUser", () => {
    it("should remove user successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "User removed successfully",
          data: {
            actions: [{ action: "user_disconnected", uid: mockUid }],
          },
        },
      };

      mockedAxios.delete.mockResolvedValue(mockResponse);

      const result = await userService.removeUser(mockCuid, mockUid);

      expect(mockedAxios.delete).toHaveBeenCalledWith(
        `/api/v1/users/${mockCuid}/${mockUid}`,
        undefined,
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should throw error when removing user fails", async () => {
      const mockError = new Error("Cannot remove user");
      mockedAxios.delete.mockRejectedValue(mockError);

      await expect(userService.removeUser(mockCuid, mockUid)).rejects.toThrow(
        "Cannot remove user"
      );
      expect(console.error).toHaveBeenCalledWith(
        "Error removing user:",
        mockError
      );
    });
  });

  describe("reconnectUser", () => {
    it("should reconnect user successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "User reconnected successfully",
          data: {
            uid: mockUid,
            isConnected: true,
          },
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await userService.reconnectUser(mockCuid, mockUid);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `/api/v1/clients/${mockCuid}/users/${mockUid}/reconnect`,
        {},
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should throw error when reconnecting user fails", async () => {
      const mockError = new Error("Cannot reconnect user");
      mockedAxios.post.mockRejectedValue(mockError);

      await expect(
        userService.reconnectUser(mockCuid, mockUid)
      ).rejects.toThrow("Cannot reconnect user");
      expect(console.error).toHaveBeenCalledWith(
        "Error reconnecting user:",
        mockError
      );
    });
  });

  describe("disconnectUser", () => {
    it("should disconnect user successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "User disconnected successfully",
          data: {
            uid: mockUid,
            isConnected: false,
          },
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await userService.disconnectUser(mockCuid, mockUid);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `/api/v1/clients/${mockCuid}/users/${mockUid}/disconnect`,
        {},
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should throw error when disconnecting user fails", async () => {
      const mockError = new Error("Cannot disconnect user");
      mockedAxios.post.mockRejectedValue(mockError);

      await expect(
        userService.disconnectUser(mockCuid, mockUid)
      ).rejects.toThrow("Cannot disconnect user");
      expect(console.error).toHaveBeenCalledWith(
        "Error disconnecting user:",
        mockError
      );
    });
  });
});
