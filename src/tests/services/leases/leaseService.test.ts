import axios from "@configs/axios";
import { leaseService } from "@services/lease";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

jest.mock("@utils/formDataTransformer", () => ({
  prepareRequestData: jest.fn((data) => ({
    data,
    headers: { "Content-Type": "application/json" },
  })),
}));

describe("LeaseService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should create a new lease", async () => {
    const leaseData = {
      type: "fixed-term",
      property: { id: "prop-123" },
      fees: { rentAmount: 1500 },
    };

    // Service returns `result` directly (no .data unwrap).
    const mockResponse = {
      success: true,
      message: "Lease created",
      data: { luid: "lease-123", ...leaseData },
    };

    mockedAxios.post.mockResolvedValue(mockResponse);

    const response = await leaseService.createLease(
      "client-123",
      leaseData as any
    );

    expect(mockedAxios.post).toHaveBeenCalledWith(
      "/api/v1/leases/client-123/",
      leaseData,
      expect.objectContaining({
        headers: expect.any(Object),
      })
    );
    expect(response.success).toBe(true);
  });

  it("should update an existing lease", async () => {
    const leaseData = {
      fees: { rentAmount: 2000, acceptedPaymentMethod: "credit_card" },
    };

    // Service returns `result` directly.
    const mockResponse = {
      success: true,
      message: "Lease updated",
      data: { luid: "lease-123", ...leaseData },
    };

    mockedAxios.patch.mockResolvedValue(mockResponse);

    const response = await leaseService.updateLease(
      "client-123",
      "lease-123",
      leaseData as any
    );

    expect(mockedAxios.patch).toHaveBeenCalledWith(
      "/api/v1/leases/client-123/lease-123",
      leaseData,
      expect.objectContaining({
        headers: expect.any(Object),
      })
    );
    expect(response.success).toBe(true);
  });

  it("should handle errors when updating a lease", async () => {
    const leaseData = { fees: { rentAmount: 2000 } };
    const mockError = new Error("Update failed");

    mockedAxios.patch.mockRejectedValue(mockError);

    await expect(
      leaseService.updateLease("client-123", "lease-123", leaseData as any)
    ).rejects.toThrow("Update failed");
  });

  it("should fetch leases with filters", async () => {
    // Service returns `result.data`, so mock resolves to an object with `.data`.
    const mockResolvedValue = {
      data: { success: true, data: [] },
    };

    mockedAxios.get.mockResolvedValue(mockResolvedValue);

    await leaseService.getFilteredLeases("client-123", {
      filter: { status: "active" },
      pagination: { page: 1, limit: 10 },
    });

    const callUrl = mockedAxios.get.mock.calls[0][0];
    expect(callUrl).toContain("filter");
  });

  it("should fetch leases without filters", async () => {
    // Service returns `result.data`.
    const mockResolvedValue = {
      data: { success: true, data: [] },
    };

    mockedAxios.get.mockResolvedValue(mockResolvedValue);

    await leaseService.getFilteredLeases("client-123");

    const callUrl = mockedAxios.get.mock.calls[0][0];
    expect(callUrl).toBe("/api/v1/leases/client-123");
  });

  it("should fetch lease statistics", async () => {
    // Service returns `result` directly.
    const mockResponse = {
      success: true,
      data: {
        leasesByStatus: { active: 10, expired: 5 },
        expiringIn30Days: 3,
        totalMonthlyRent: 15000,
        occupancyRate: 85.5,
      },
    };

    mockedAxios.get.mockResolvedValue(mockResponse);

    const response = await leaseService.getLeaseStats("client-123");

    expect(mockedAxios.get).toHaveBeenCalledWith(
      "/api/v1/leases/client-123/stats",
      {}
    );
    expect(response).toBeDefined();
  });

  it("should fetch expiring leases with default days", async () => {
    // Service returns `result.data`. Mock has `.data` as an array.
    const mockResolvedValue = {
      data: [
        { luid: "lease-1", endDate: "2025-12-01" },
        { luid: "lease-2", endDate: "2025-12-15" },
      ],
    };

    mockedAxios.get.mockResolvedValue(mockResolvedValue);

    const response = await leaseService.getExpiringLeases("client-123");

    expect(mockedAxios.get).toHaveBeenCalledWith(
      "/api/v1/leases/client-123/expiring?days=30",
      {}
    );
    expect(response).toHaveLength(2);
  });

  it("should fetch expiring leases with custom days", async () => {
    const mockResolvedValue = {
      data: { success: true, data: [] },
    };

    mockedAxios.get.mockResolvedValue(mockResolvedValue);

    await leaseService.getExpiringLeases("client-123", 60);

    expect(mockedAxios.get).toHaveBeenCalledWith(
      "/api/v1/leases/client-123/expiring?days=60",
      {}
    );
  });

  it("should fetch leaseable properties without units", async () => {
    // Service returns `result` directly (the full axios response).
    const mockResponse = {
      data: {
        success: true,
        data: {
          items: [
            { id: "prop-1", name: "Property 1" },
            { id: "prop-2", name: "Property 2" },
          ],
          metadata: { filteredProperties: [], filteredCount: 0 },
        },
      },
    };

    mockedAxios.get.mockResolvedValue(mockResponse);

    const response = await leaseService.getLeaseableProperties(
      "client-123",
      false
    );

    expect(mockedAxios.get).toHaveBeenCalledWith(
      "/api/v1/properties/client-123/leaseable",
      {}
    );
    expect((response as any).data.data.items).toHaveLength(2);
  });

  it("should fetch leaseable properties with units", async () => {
    const mockResponse = {
      data: {
        success: true,
        data: {
          items: [
            {
              id: "prop-1",
              name: "Property 1",
              units: [{ id: "unit-1", unitNumber: "101" }],
            },
          ],
          metadata: null,
        },
      },
    };

    mockedAxios.get.mockResolvedValue(mockResponse);

    const response = await leaseService.getLeaseableProperties(
      "client-123",
      true
    );

    expect(mockedAxios.get).toHaveBeenCalledWith(
      "/api/v1/properties/client-123/leaseable?fetchUnits=true",
      {}
    );
    expect((response as any).data.data.items[0].units).toBeDefined();
  });

  it("sends manual activation as multipart form data", async () => {
    const signedDocument = new File(["%PDF-1.4"], "signed.pdf", {
      type: "application/pdf",
    });
    const signedBy = [
      {
        name: "Jane Tenant",
        email: "jane@example.com",
        role: "tenant" as const,
      },
    ];
    const mockResponse = {
      success: true,
      message: "Lease activated successfully",
      data: { luid: "lease-123", status: "active" },
    };
    mockedAxios.post.mockResolvedValue(mockResponse);

    const response = await leaseService.manuallyActivateLease(
      "client-123",
      "lease-123",
      {
        signedDocument,
        signedDate: "2025-12-10",
        moveInDate: "2026-01-01",
        notes: "Signed in person",
        signedBy,
      }
    );

    const [url, body, config] = mockedAxios.post.mock.calls[0];
    expect(url).toBe("/api/v1/leases/client-123/lease-123/activate");
    expect(config).toEqual({ formId: "manually-activate-lease-lease-123" });
    expect(body).toBeInstanceOf(FormData);
    const formData = body as FormData;
    expect(formData.get("signedDocument")).toBe(signedDocument);
    expect(formData.get("signedDate")).toBe("2025-12-10");
    expect(formData.get("moveInDate")).toBe("2026-01-01");
    expect(formData.get("notes")).toBe("Signed in person");
    expect(JSON.parse(formData.get("signedBy") as string)).toEqual(signedBy);
    expect(response.success).toBe(true);
  });

  it("leaves optional manual activation fields out when empty", async () => {
    mockedAxios.post.mockResolvedValue({ success: true });
    const signedDocument = new File(["%PDF-1.4"], "signed.pdf", {
      type: "application/pdf",
    });

    await leaseService.manuallyActivateLease("client-123", "lease-123", {
      signedDocument,
      signedDate: "2025-12-10",
    });

    const formData = mockedAxios.post.mock.calls[0][1] as FormData;
    expect(formData.has("moveInDate")).toBe(false);
    expect(formData.has("notes")).toBe(false);
    expect(formData.has("signedBy")).toBe(false);
  });

  it("should handle errors when manually activating a lease", async () => {
    mockedAxios.post.mockRejectedValue(new Error("Activation failed"));

    await expect(
      leaseService.manuallyActivateLease("client-123", "lease-123", {
        signedDocument: new File(["x"], "signed.pdf"),
        signedDate: "2025-12-10",
      })
    ).rejects.toThrow("Activation failed");
  });

  it("returns the renewal decision with the drafted renewal luid", async () => {
    const mockResponse = {
      success: true,
      message: "Renewal approved",
      data: { lease: { luid: "lease-123" }, renewalLuid: "renewal-456" },
    };
    mockedAxios.patch.mockResolvedValue(mockResponse);

    const response = await leaseService.decideRenewalRequest(
      "client-123",
      "lease-123",
      { approved: true }
    );

    expect(mockedAxios.patch).toHaveBeenCalledWith(
      "/api/v1/leases/client-123/lease-123/renewal-request",
      { approved: true },
      { formId: "decide-renewal-request-lease-123" }
    );
    expect(response.data.renewalLuid).toBe("renewal-456");
  });

  it("fetches pending renewal requests", async () => {
    const mockResponse = {
      success: true,
      data: [{ luid: "lease-123", requestedTermMonths: 12 }],
    };
    mockedAxios.get.mockResolvedValue(mockResponse);

    const response = await leaseService.getPendingRenewalRequests("client-123");

    expect(mockedAxios.get).toHaveBeenCalledWith(
      "/api/v1/leases/client-123/renewal-requests",
      {}
    );
    expect(response.data).toHaveLength(1);
  });

  it("should terminate a lease", async () => {
    const terminationData = {
      terminationDate: "2025-12-31",
      terminationReason: "Tenant requested early termination",
      refundAmount: 150000,
      notes: "Full security deposit refund",
    };

    // Service returns `result` directly.
    const mockResponse = {
      success: true,
      message: "Lease terminated successfully",
      data: {
        luid: "lease-123",
        status: "terminated",
        terminationDate: "2025-12-31",
      },
    };

    mockedAxios.post.mockResolvedValue(mockResponse);

    const response = await leaseService.terminateLease(
      "client-123",
      "lease-123",
      terminationData
    );

    expect(mockedAxios.post).toHaveBeenCalledWith(
      "/api/v1/leases/client-123/lease-123/terminate",
      terminationData,
      { formId: "terminate-lease-lease-123" }
    );
    expect(response.success).toBe(true);
    expect(response.data.status).toBe("terminated");
  });

  it("should terminate a lease without refund amount", async () => {
    const terminationData = {
      terminationDate: "2025-12-31",
      terminationReason: "Lease violation found",
      notes: "No refund due to damages",
    };

    // Service returns `result` directly.
    const mockResponse = {
      success: true,
      message: "Lease terminated successfully",
      data: {
        luid: "lease-123",
        status: "terminated",
      },
    };

    mockedAxios.post.mockResolvedValue(mockResponse);

    const response = await leaseService.terminateLease(
      "client-123",
      "lease-123",
      terminationData
    );

    expect(mockedAxios.post).toHaveBeenCalledWith(
      "/api/v1/leases/client-123/lease-123/terminate",
      terminationData,
      { formId: "terminate-lease-lease-123" }
    );
    expect(response.success).toBe(true);
  });

  it("should handle errors when terminating a lease", async () => {
    const terminationData = {
      terminationDate: "2025-12-31",
      terminationReason: "Test termination reason",
    };
    const mockError = new Error("Termination failed");

    mockedAxios.post.mockRejectedValue(mockError);

    await expect(
      leaseService.terminateLease("client-123", "lease-123", terminationData)
    ).rejects.toThrow("Termination failed");
  });
});
