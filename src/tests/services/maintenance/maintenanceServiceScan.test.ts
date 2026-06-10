import axios from "@configs/axios";
import { maintenanceService } from "@services/maintenance";

jest.mock("@configs/axios");

const mockedAxios = axios as jest.Mocked<typeof axios>;

afterEach(() => {
  jest.clearAllMocks();
});

describe("MaintenanceService.scanInvoice", () => {
  const CUID = "client-001";
  const MRUID = "MR-TEST001";

  it("posts file as FormData to scan_invoice endpoint", async () => {
    const responseData = {
      success: true,
      data: {
        extracted: {
          description: "Plumbing repair",
          amountInCents: 18500,
          currency: "USD",
          lineItems: [
            {
              description: "Faucet cartridge",
              quantity: 1,
              unitPriceInCents: 4500,
              amountInCents: 4500,
            },
          ],
          vendorName: "Joe's Plumbing",
          invoiceNumber: "INV-001",
          confidence: 0.95,
        },
        attachment: {
          url: "https://s3.example.com/inv.jpg",
          key: "invoices/inv.jpg",
        },
      },
    };

    mockedAxios.post.mockResolvedValue(responseData);

    const file = new File(["fake-image-data"], "invoice.jpg", {
      type: "image/jpeg",
    });
    const result = await maintenanceService.scanInvoice(CUID, MRUID, file);

    expect(mockedAxios.post).toHaveBeenCalledWith(
      `/api/v1/maintenance_requests/${CUID}/${MRUID}/scan_invoice`,
      expect.any(FormData),
      expect.objectContaining({
        headers: { "Content-Type": "multipart/form-data" },
      })
    );

    expect(result.success).toBe(true);
    expect(result.data.extracted.description).toBe("Plumbing repair");
    expect(result.data.extracted.amountInCents).toBe(18500);
    expect(result.data.extracted.lineItems).toHaveLength(1);
    expect(result.data.attachment?.url).toBe("https://s3.example.com/inv.jpg");
  });

  it("passes the file under the 'invoice' field name in FormData", async () => {
    mockedAxios.post.mockResolvedValue({
      success: true,
      data: {
        extracted: {
          description: "Test",
          amountInCents: 100,
          currency: "USD",
          lineItems: [],
          confidence: 0.5,
        },
      },
    });

    const file = new File(["pdf-content"], "receipt.pdf", {
      type: "application/pdf",
    });
    await maintenanceService.scanInvoice(CUID, MRUID, file);

    const formData = mockedAxios.post.mock.calls[0][1] as FormData;
    expect(formData.get("invoice")).toBeTruthy();
  });

  it("rejects when the API returns an error", async () => {
    mockedAxios.post.mockRejectedValue({
      response: { status: 422, data: { message: "Scanning disabled" } },
    });

    const file = new File(["data"], "invoice.jpg", { type: "image/jpeg" });

    await expect(
      maintenanceService.scanInvoice(CUID, MRUID, file)
    ).rejects.toMatchObject({
      response: { status: 422 },
    });
  });
});
