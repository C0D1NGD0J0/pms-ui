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

    it("should append managedByUid filter when provided", async () => {
      mockedAxios.get.mockResolvedValue({
        success: true,
        data: { items: [], pagination: {} },
      });

      await maintenanceService.listRequests(CUID, {
        managedByUid: "user-789",
        limit: 50,
      });

      const calledUrl = mockedAxios.get.mock.calls[0][0] as string;
      expect(calledUrl).toContain("managedByUid=user-789");
      expect(calledUrl).toContain("limit=50");
    });
  });

  // ── getStats ──────────────────────────────────────────────────────────────

  describe("getStats", () => {
    it("should GET stats endpoint", async () => {
      mockedAxios.get.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.getStats(CUID);

      expect(mockedAxios.get).toHaveBeenCalledWith(`${BASE}/${CUID}/stats`);
    });
  });

  // ── getRequest ────────────────────────────────────────────────────────────

  describe("getRequest", () => {
    it("should GET single request endpoint", async () => {
      mockedAxios.get.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.getRequest(CUID, MRUID);

      expect(mockedAxios.get).toHaveBeenCalledWith(`${BASE}/${CUID}/${MRUID}`);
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

  // ── assignVendor ──────────────────────────────────────────────────────────

  describe("assignVendor", () => {
    it("should PATCH vendor_assignment with correct payload", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.assignVendor(CUID, MRUID, {
        vuid: "ven-001",
        scheduledDate: "2026-04-15",
        estimatedCost: 15000,
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/vendor_assignment`,
        { vuid: "ven-001", scheduledDate: "2026-04-15", estimatedCost: 15000 },
        { formId: `assign-vendor-${MRUID}` }
      );
    });
  });

  // ── respondToAssignment ───────────────────────────────────────────────────

  describe("respondToAssignment", () => {
    it("should PATCH assignment with action:accept", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.respondToAssignment(CUID, MRUID, {
        action: "accept",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/assignment`,
        { action: "accept" },
        { formId: `respond-to-assignment-${MRUID}` }
      );
    });

    it("should PATCH assignment with action:decline and reason", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.respondToAssignment(CUID, MRUID, {
        action: "decline",
        reason: "Not available",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/assignment`,
        { action: "decline", reason: "Not available" },
        { formId: `respond-to-assignment-${MRUID}` }
      );
    });

    it("should PATCH assignment with action:abandon", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.respondToAssignment(CUID, MRUID, {
        action: "abandon",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/assignment`,
        { action: "abandon" },
        { formId: `respond-to-assignment-${MRUID}` }
      );
    });
  });

  // ── markWorkDone ─────────────────────────────────────────────────────────

  describe("markWorkDone", () => {
    it("should PATCH mark_work_done", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.markWorkDone(CUID, MRUID, {
        completionNotes: "Fixed the faucet",
        actualCost: 32000,
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/mark_work_done`,
        { completionNotes: "Fixed the faucet", actualCost: 32000 },
        { formId: `mark-work-done-${MRUID}` }
      );
    });
  });

  // ── cancelRequest ─────────────────────────────────────────────────────────

  describe("cancelRequest", () => {
    it("should PATCH cancel_request", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.cancelRequest(CUID, MRUID, {
        reason: "Resolved",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/cancel_request`,
        { reason: "Resolved" },
        { formId: `cancel-maintenance-request-${MRUID}` }
      );
    });
  });

  // ── updateRequest ─────────────────────────────────────────────────────────

  describe("updateRequest", () => {
    it("should PATCH update_request with the provided fields", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.updateRequest(CUID, MRUID, {
        title: "Updated title",
        description: { text: "Updated description text." },
        category: "electrical",
        priority: "high",
        permissionToEnter: false,
        hasPet: true,
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/update_request`,
        {
          title: "Updated title",
          description: { text: "Updated description text." },
          category: "electrical",
          priority: "high",
          permissionToEnter: false,
          hasPet: true,
        },
        { formId: `update-maintenance-request-${MRUID}` }
      );
    });

    it("should PATCH update_request with partial fields (only priority)", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.updateRequest(CUID, MRUID, {
        priority: "urgent",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/update_request`,
        { priority: "urgent" },
        expect.anything()
      );
    });

    it("should include availabilityInfo when provided", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.updateRequest(CUID, MRUID, {
        availabilityInfo: {
          preferredDate: "2026-05-20",
          options: ["morning", "afternoon"],
        },
      });

      const [url, body] = mockedAxios.patch.mock.calls[0] as [string, object];
      expect(url).toBe(`${BASE}/${CUID}/${MRUID}/update_request`);
      expect(body).toMatchObject({
        availabilityInfo: {
          preferredDate: "2026-05-20",
          options: ["morning", "afternoon"],
        },
      });
    });
  });

  // ── submitWorkOrder ───────────────────────────────────────────────────────

  describe("submitWorkOrder", () => {
    it("should POST work_order", async () => {
      mockedAxios.post.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.submitWorkOrder(CUID, MRUID, {
        scope: "Replace faucet cartridge",
        estimatedCostInCents: 18500,
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/work_order`,
        { scope: "Replace faucet cartridge", estimatedCostInCents: 18500 },
        expect.anything()
      );
    });
  });

  // ── reviewWorkOrder ───────────────────────────────────────────────────────

  describe("reviewWorkOrder", () => {
    it("should PATCH work_order_review with approve action", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.reviewWorkOrder(CUID, MRUID, {
        action: "approve",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/work_order_review`,
        { action: "approve" },
        expect.anything()
      );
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
      expect(url).toBe(`${BASE}/${CUID}/${MRUID}/create_invoice`);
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

  // ── reviewInvoice ─────────────────────────────────────────────────────────

  describe("reviewInvoice", () => {
    it("should PATCH invoice_review with approve action", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.reviewInvoice(CUID, MRUID, {
        action: "approve",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/invoice_review`,
        { action: "approve" },
        expect.anything()
      );
    });

    it("should PATCH invoice_review with reject action and rejectionReason", async () => {
      mockedAxios.patch.mockResolvedValue({ success: true, data: {} });

      await maintenanceService.reviewInvoice(CUID, MRUID, {
        action: "reject",
        rejectionReason: "Missing itemised breakdown for labour costs",
      });

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        `${BASE}/${CUID}/${MRUID}/invoice_review`,
        {
          action: "reject",
          rejectionReason: "Missing itemised breakdown for labour costs",
        },
        expect.anything()
      );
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

  it("sets vendorName to null when vendorId is absent", () => {
    const item = rawToListItem(base);
    expect(item.vendorName).toBeNull();
  });
});
