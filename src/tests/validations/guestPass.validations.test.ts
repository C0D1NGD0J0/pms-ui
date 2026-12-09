import {
  createGuestPassAdminSchema,
  createGuestPassSchema,
} from "@validations/guestPass.validations";

// ── Helpers ───────────────────────────────────────────────────────────────────

function validTenantPass(overrides: Record<string, unknown> = {}) {
  return {
    visitorName: "John Doe",
    purpose: "Delivery",
    sendViaSms: true,
    sendViaEmail: false,
    visitorPhone: "+1 555-000-0000",
    visitorEmail: "",
    expiryMinutes: 30,
    hostNotes: "",
    ...overrides,
  };
}

function validAdminPass(overrides: Record<string, unknown> = {}) {
  return {
    propertyId: "prop-123",
    unitId: "",
    hostName: "Jane Smith",
    hostPhone: "+1 555-111-1111",
    visitorName: "John Doe",
    purpose: "Delivery",
    sendViaSms: true,
    sendViaEmail: false,
    visitorPhone: "+1 555-000-0000",
    visitorEmail: "",
    expiryMinutes: 30,
    hostNotes: "",
    ...overrides,
  };
}

// ── Tenant Form Schema ──────────────────────────────────────────────────────

describe("createGuestPassSchema", () => {
  it("passes with valid SMS delivery", () => {
    const result = createGuestPassSchema.safeParse(validTenantPass());
    expect(result.success).toBe(true);
  });

  it("passes with valid email delivery", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({
        sendViaSms: false,
        sendViaEmail: true,
        visitorPhone: "",
        visitorEmail: "visitor@email.com",
      })
    );
    expect(result.success).toBe(true);
  });

  it("fails when no delivery method is selected", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({ sendViaSms: false, sendViaEmail: false })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain(
        "At least one delivery method must be selected"
      );
    }
  });

  it("fails when SMS selected but no phone provided", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({ sendViaSms: true, visitorPhone: "" })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain("Phone is required when sending via SMS");
    }
  });

  it("fails when email selected but no email provided", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({
        sendViaSms: false,
        sendViaEmail: true,
        visitorEmail: "",
      })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain("Email is required when sending via email");
    }
  });

  it("fails with invalid email format", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({
        sendViaSms: false,
        sendViaEmail: true,
        visitorEmail: "not-an-email",
      })
    );
    expect(result.success).toBe(false);
  });

  it("fails when visitor name is too short", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({ visitorName: "A" })
    );
    expect(result.success).toBe(false);
  });

  it("fails when visitor name exceeds 100 characters", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({ visitorName: "A".repeat(101) })
    );
    expect(result.success).toBe(false);
  });

  it("fails when expiryMinutes is below 15", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({ expiryMinutes: 10 })
    );
    expect(result.success).toBe(false);
  });

  it("fails when expiryMinutes exceeds 120", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({ expiryMinutes: 180 })
    );
    expect(result.success).toBe(false);
  });

  it("fails when hostNotes exceeds 500 characters", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({ hostNotes: "A".repeat(501) })
    );
    expect(result.success).toBe(false);
  });

  it("fails when purpose exceeds 200 characters", () => {
    const result = createGuestPassSchema.safeParse(
      validTenantPass({ purpose: "A".repeat(201) })
    );
    expect(result.success).toBe(false);
  });

  it("keeps hostNotes in the parsed output sent to the API", () => {
    const result = createGuestPassAdminSchema.safeParse(
      validAdminPass({ hostNotes: "Use the loading dock" })
    );
    expect(result.success && result.data.hostNotes).toBe(
      "Use the loading dock"
    );
  });
});

// ── Admin Form Schema ───────────────────────────────────────────────────────

describe("createGuestPassAdminSchema", () => {
  it("passes with all required fields", () => {
    const result = createGuestPassAdminSchema.safeParse(validAdminPass());
    expect(result.success).toBe(true);
  });

  it("fails when propertyId is missing", () => {
    const result = createGuestPassAdminSchema.safeParse(
      validAdminPass({ propertyId: "" })
    );
    expect(result.success).toBe(false);
  });

  it("fails when hostName is too short", () => {
    const result = createGuestPassAdminSchema.safeParse(
      validAdminPass({ hostName: "A" })
    );
    expect(result.success).toBe(false);
  });

  it("inherits delivery method validation from tenant schema", () => {
    const result = createGuestPassAdminSchema.safeParse(
      validAdminPass({ sendViaSms: false, sendViaEmail: false })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain(
        "At least one delivery method must be selected"
      );
    }
  });
});
