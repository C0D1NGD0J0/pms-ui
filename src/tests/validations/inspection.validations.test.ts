import { scheduleInspectionSchema } from "@validations/inspection.validations";

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    type: "move_in",
    leaseId: "lease-123",
    scheduledDate: "2026-08-01",
    inspectorId: "staff-1",
    notes: "Check all rooms",
    refundDeposit: false,
    ...overrides,
  };
}

describe("scheduleInspectionSchema", () => {
  it("passes with a fully valid submission", () => {
    const result = scheduleInspectionSchema.safeParse(validPayload());
    expect(result.success).toBe(true);
  });

  it("fails when type is missing", () => {
    const result = scheduleInspectionSchema.safeParse(
      validPayload({ type: "" })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("type");
    }
  });

  it("fails when scheduledDate is missing", () => {
    const result = scheduleInspectionSchema.safeParse(
      validPayload({ scheduledDate: "" })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("scheduledDate");
    }
  });

  it("passes when optional fields are omitted", () => {
    const result = scheduleInspectionSchema.safeParse({
      type: "move_out",
      leaseId: "lease-456",
      scheduledDate: "2026-09-15",
    });
    expect(result.success).toBe(true);
  });

  it("accepts valid data with propertyId (no leaseId)", () => {
    const result = scheduleInspectionSchema.safeParse({
      type: "routine",
      propertyId: "prop-1",
      scheduledDate: "2026-08-01",
      inspectorId: "staff-1",
    });
    expect(result.success).toBe(true);
  });

  it("rejects when neither leaseId nor propertyId provided", () => {
    const result = scheduleInspectionSchema.safeParse({
      type: "routine",
      scheduledDate: "2026-08-01",
      inspectorId: "staff-1",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("leaseId");
    }
  });
});
