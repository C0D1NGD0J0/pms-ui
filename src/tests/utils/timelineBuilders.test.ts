import type { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";
import {
  buildServiceRequestTimeline,
  SR_PORTAL_ROLE,
} from "@utils/timelineBuilders";

// Minimal request fixture — only the fields the timeline builder reads
const base: Partial<MaintenanceRequest> = {
  status: "open",
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-02T00:00:00Z",
};

const withAssignment: Partial<MaintenanceRequest> = {
  ...base,
  status: "assigned",
  assignedAt: "2024-01-03T00:00:00Z",
  vendorId: "vendor-1",
  vendorName: "ACME Repairs",
};

const withWorkOrder: Partial<MaintenanceRequest> = {
  ...withAssignment,
  workOrder: {
    status: "pending_review",
    submittedAt: "2024-01-04T00:00:00Z",
    estimatedCostInCents: 5000,
  } as any,
};

const completed: Partial<MaintenanceRequest> = {
  ...withWorkOrder,
  status: "completed",
  completedAt: "2024-01-10T00:00:00Z",
};

const cancelled: Partial<MaintenanceRequest> = {
  ...base,
  status: "cancelled",
};

// ── Vendor role ───────────────────────────────────────────────────────────────

describe(`buildServiceRequestTimeline — ${SR_PORTAL_ROLE.VENDOR}`, () => {
  it("excludes Request Submitted event", () => {
    const titles = buildServiceRequestTimeline(
      base as MaintenanceRequest,
      SR_PORTAL_ROLE.VENDOR
    ).map((i) => i.title);

    expect(titles).not.toContain("Request Submitted");
  });

  it("excludes Request Received/Opened event", () => {
    const titles = buildServiceRequestTimeline(
      { ...base, status: "open" } as MaintenanceRequest,
      SR_PORTAL_ROLE.VENDOR
    ).map((i) => i.title);

    expect(titles).not.toContain("Request Opened");
    expect(titles).not.toContain("Request Received");
  });

  it("labels assignment as 'Assigned to You'", () => {
    const items = buildServiceRequestTimeline(
      withAssignment as MaintenanceRequest,
      SR_PORTAL_ROLE.VENDOR
    );

    const assigned = items.find((i) => i.title === "Assigned to You");
    expect(assigned).toBeDefined();
    expect(assigned?.desc).toBe("ACME Repairs");
  });

  it("does NOT include WO estimated cost in timeline desc", () => {
    const items = buildServiceRequestTimeline(
      withWorkOrder as MaintenanceRequest,
      SR_PORTAL_ROLE.VENDOR
    );

    const wo = items.find((i) => i.title === "Work Order Submitted");
    expect(wo).toBeDefined();
    expect(wo?.desc).toBeUndefined();
  });

  it("DOES include Work Order Submitted and Approved events", () => {
    const withApprovedWO: Partial<MaintenanceRequest> = {
      ...withAssignment,
      workOrder: {
        status: "approved",
        submittedAt: "2024-01-04T00:00:00Z",
        reviewedAt: "2024-01-05T00:00:00Z",
        estimatedCostInCents: 5000,
      } as any,
    };
    const titles = buildServiceRequestTimeline(
      withApprovedWO as MaintenanceRequest,
      SR_PORTAL_ROLE.VENDOR
    ).map((i) => i.title);

    expect(titles).toContain("Work Order Submitted");
    expect(titles).toContain("Work Order Approved");
  });
});

// ── PM role ───────────────────────────────────────────────────────────────────

describe(`buildServiceRequestTimeline — ${SR_PORTAL_ROLE.PM}`, () => {
  it("includes Request Submitted event", () => {
    const titles = buildServiceRequestTimeline(
      base as MaintenanceRequest,
      SR_PORTAL_ROLE.PM
    ).map((i) => i.title);

    expect(titles).toContain("Request Submitted");
  });

  it("uses 'Request Opened' label (not tenant wording)", () => {
    const titles = buildServiceRequestTimeline(
      { ...base, status: "open" } as MaintenanceRequest,
      SR_PORTAL_ROLE.PM
    ).map((i) => i.title);

    expect(titles).toContain("Request Opened");
    expect(titles).not.toContain("Request Received");
  });

  it("labels assignment as 'Vendor Assigned'", () => {
    const titles = buildServiceRequestTimeline(
      withAssignment as MaintenanceRequest,
      SR_PORTAL_ROLE.PM
    ).map((i) => i.title);

    expect(titles).toContain("Vendor Assigned");
    expect(titles).not.toContain("Assigned to You");
  });

  it("includes WO estimated cost in timeline desc", () => {
    const items = buildServiceRequestTimeline(
      withWorkOrder as MaintenanceRequest,
      SR_PORTAL_ROLE.PM
    );

    const wo = items.find((i) => i.title === "Work Order Submitted");
    expect(wo).toBeDefined();
    expect(wo?.desc).toMatch(/\$/);
  });

  it("'Completion' label for completed status", () => {
    const titles = buildServiceRequestTimeline(
      completed as MaintenanceRequest,
      SR_PORTAL_ROLE.PM
    ).map((i) => i.title);

    expect(titles).toContain("Completed");
    expect(titles).not.toContain("Work Completed");
  });

  it("shows Cancelled item and returns early for cancelled status", () => {
    const items = buildServiceRequestTimeline(
      cancelled as MaintenanceRequest,
      SR_PORTAL_ROLE.PM
    );
    const titles = items.map((i) => i.title);

    expect(titles).toContain("Cancelled");
    // No future items after cancel
    expect(titles).not.toContain("Awaiting Assignment");
    expect(titles).not.toContain("Completion");
  });
});

// ── Tenant role ───────────────────────────────────────────────────────────────

describe(`buildServiceRequestTimeline — ${SR_PORTAL_ROLE.TENANT}`, () => {
  it("includes Request Submitted event", () => {
    const titles = buildServiceRequestTimeline(
      base as MaintenanceRequest,
      SR_PORTAL_ROLE.TENANT
    ).map((i) => i.title);

    expect(titles).toContain("Request Submitted");
  });

  it("uses 'Request Received' label (not PM wording)", () => {
    const titles = buildServiceRequestTimeline(
      { ...base, status: "open" } as MaintenanceRequest,
      SR_PORTAL_ROLE.TENANT
    ).map((i) => i.title);

    expect(titles).toContain("Request Received");
    expect(titles).not.toContain("Request Opened");
  });

  it("does NOT include Work Order Submitted/Approved events (PM-internal)", () => {
    const titles = buildServiceRequestTimeline(
      withWorkOrder as MaintenanceRequest,
      SR_PORTAL_ROLE.TENANT
    ).map((i) => i.title);

    expect(titles).not.toContain("Work Order Submitted");
    expect(titles).not.toContain("Work Order Approved");
    expect(titles).not.toContain("Work Order Rejected");
  });

  it("'Work Completed' label for completed status", () => {
    const titles = buildServiceRequestTimeline(
      completed as MaintenanceRequest,
      SR_PORTAL_ROLE.TENANT
    ).map((i) => i.title);

    expect(titles).toContain("Work Completed");
    expect(titles).not.toContain("Completed");
  });

  it("shows 'Request Cancelled' label for cancelled status", () => {
    const titles = buildServiceRequestTimeline(
      cancelled as MaintenanceRequest,
      SR_PORTAL_ROLE.TENANT
    ).map((i) => i.title);

    expect(titles).toContain("Request Cancelled");
    expect(titles).not.toContain("Cancelled");
  });
});

// ── Default role (PM) ─────────────────────────────────────────────────────────

describe("buildServiceRequestTimeline — default role", () => {
  it("defaults to PM behaviour when role is omitted", () => {
    const withRole = buildServiceRequestTimeline(
      base as MaintenanceRequest,
      SR_PORTAL_ROLE.PM
    );
    const withDefault = buildServiceRequestTimeline(base as MaintenanceRequest);

    expect(withDefault.map((i) => i.title)).toEqual(
      withRole.map((i) => i.title)
    );
  });
});
