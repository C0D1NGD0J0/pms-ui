import axios from "@configs/axios";
import {
  maintenanceService,
  rawToListItem,
  RawMRListItem,
} from "@services/maintenance";

jest.mock("@configs/axios");

const mockedAxios = axios as jest.Mocked<typeof axios>;

const CUID = "test-cuid";
const MRUID = "MR-TEST001";
const BASE = "/api/v1/maintenance_requests";

describe("MaintenanceService", () => {
  beforeEach(() => jest.clearAllMocks());

  // ── listRequests ──────────────────────────────────────────────────────────

  describe("listRequests", () => {
    it("should GET list endpoint without filters", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { items: [], pagination: {} },
      });

      await maintenanceService.listRequests(CUID);

      expect(mockedAxios.get).toHaveBeenCalledWith(`${BASE}/${CUID}`);
    });

    it("should append query params when filters are provided", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { items: [], pagination: {} },
      });

      await maintenanceService.listRequests(CUID, {
        status: "open",
        priority: "high",
        category: "plumbing",
        page: 2,
        limit: 10,
      });

      const calledUrl = mockedAxios.get.mock.calls[0][0] as string;
      expect(calledUrl).toContain("status=open");
      expect(calledUrl).toContain("priority=high");
      expect(calledUrl).toContain("category=plumbing");
      expect(calledUrl).toContain("page=2");
      expect(calledUrl).toContain("limit=10");
    });
  });

  // ── createRequest ─────────────────────────────────────────────────────────

  describe("createRequest", () => {
    const basePayload = {
      pid: "prop-1",
      title: "Leaking faucet",
      description: { text: "Water is leaking." },
      category: "plumbing",
      permissionToEnter: true,
    };

    it("should POST JSON when no media files provided", async () => {
      mockedAxios.post.mockResolvedValue({
        success: true,
        data: { mruid: MRUID },
      });

      await maintenanceService.createRequest(CUID, basePayload);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}`,
        basePayload,
        { formId: `create-maintenance-request-${CUID}` }
      );
    });

    it("should POST FormData when media files are provided", async () => {
      mockedAxios.post.mockResolvedValue({
        success: true,
        data: { mruid: MRUID },
      });
      const file = new File(["data"], "photo.jpg", { type: "image/jpeg" });

      await maintenanceService.createRequest(CUID, {
        ...basePayload,
        media: [file],
      });

      const [url, body, config] = mockedAxios.post.mock.calls[0] as [
        string,
        FormData,
        Record<string, unknown>,
      ];
      expect(url).toBe(`${BASE}/${CUID}`);
      expect(body).toBeInstanceOf(FormData);
      expect(config.formId).toBe(`create-maintenance-request-${CUID}`);
    });
  });

  // ── submitInvoice ─────────────────────────────────────────────────────────

  describe("submitInvoice", () => {
    it("should POST create_invoice with amount converted dollars → cents", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.submitInvoice(CUID, MRUID, {
        amount: 250, // dollars
        description: "Replaced faucet cartridge and supply lines",
        currency: "USD",
      });

      const [url, body] = mockedAxios.post.mock.calls[0] as [
        string,
        { amount: number; description: string; currency: string },
      ];
      expect(url).toBe(`${BASE}/${CUID}/${MRUID}/invoices`);
      expect(body.amount).toBe(25000); // 250 dollars → 25000 cents
      expect(body.description).toBe(
        "Replaced faucet cartridge and supply lines"
      );
    });

    it("rounds fractional dollar amounts to nearest cent", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.submitInvoice(CUID, MRUID, {
        amount: 99.999,
        description: "Test",
      });

      const [, body] = mockedAxios.post.mock.calls[0] as [
        string,
        { amount: number },
      ];
      expect(body.amount).toBe(10000); // Math.round(99.999 * 100) = 10000
    });
  });
});

// ── rawToListItem transform ────────────────────────────────────────────────────

describe("rawToListItem", () => {
  const base: RawMRListItem = {
    _id: "doc-1",
    mruid: "MR-001",
    cuid: CUID,
    title: "Leaking faucet",
    category: "plumbing",
    priority: "high",
    status: "open",
    createdAt: "2026-03-20T09:00:00Z",
  };

  it("builds propertyAddress from fullAddress", () => {
    const item = rawToListItem({
      ...base,
      propertyId: { _id: "p1", address: { fullAddress: "123 Main St" } },
    });
    expect(item.propertyAddress).toBe("123 Main St");
  });

  it("falls back to propertyId.title when fullAddress is absent", () => {
    const item = rawToListItem({
      ...base,
      propertyId: { _id: "p1", title: "Riverside Apartments" },
    });
    expect(item.propertyAddress).toBe("Riverside Apartments");
  });

  it("keeps the AI triage state so the list can show its badge", () => {
    const aiAnalysis = {
      confidence: 0.92,
      processedAt: "2026-03-20T09:01:00Z",
      accepted: true,
    };
    expect(rawToListItem({ ...base, aiAnalysis }).aiAnalysis).toEqual(
      aiAnalysis
    );
    expect(rawToListItem(base).aiAnalysis).toBeUndefined();
  });

  it("sets propertyAddress to empty string when propertyId is absent", () => {
    const item = rawToListItem(base);
    expect(item.propertyAddress).toBe("");
  });

  it("builds vendorName from firstName + lastName", () => {
    const item = rawToListItem({
      ...base,
      vendorId: { _id: "v1", firstName: "Joe", lastName: "Smith" },
    });
    expect(item.vendorName).toBe("Joe Smith");
  });

  it("sets vendorName to null when vendorId is null", () => {
    const item = rawToListItem({ ...base, vendorId: null });
    expect(item.vendorName).toBeNull();
  });
});
