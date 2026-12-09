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
});
