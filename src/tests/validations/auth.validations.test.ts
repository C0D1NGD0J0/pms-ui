import {
  ChangePasswordSchema,
  LoginSchema,
} from "@validations/auth.validations";

// ── LoginSchema ─────────────────────────────────────────────────────────────

describe("LoginSchema", () => {
  it("passes with valid email and password", () => {
    const result = LoginSchema.safeParse({
      email: "user@example.com",
      password: "secret123",
      rememberMe: false,
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid email", () => {
    const result = LoginSchema.safeParse({
      email: "not-an-email",
      password: "secret123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty email", () => {
    const result = LoginSchema.safeParse({
      email: "",
      password: "secret123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects password shorter than 6 characters", () => {
    const result = LoginSchema.safeParse({
      email: "user@example.com",
      password: "abc",
    });
    expect(result.success).toBe(false);
  });

  it("allows optional rememberMe", () => {
    const result = LoginSchema.safeParse({
      email: "user@example.com",
      password: "secret",
    });
    expect(result.success).toBe(true);
  });
});

// ── ChangePasswordSchema ────────────────────────────────────────────────────

function validChangePassword(overrides: Record<string, unknown> = {}) {
  return {
    currentPassword: "OldPass1",
    newPassword: "NewPass1",
    confirmPassword: "NewPass1",
    ...overrides,
  };
}

describe("ChangePasswordSchema", () => {
  it("passes with valid data", () => {
    const result = ChangePasswordSchema.safeParse(validChangePassword());
    expect(result.success).toBe(true);
  });

  it("requires current password", () => {
    const result = ChangePasswordSchema.safeParse(
      validChangePassword({ currentPassword: "" })
    );
    expect(result.success).toBe(false);
  });

  it("rejects new password shorter than 8 characters", () => {
    const result = ChangePasswordSchema.safeParse(
      validChangePassword({ newPassword: "Abc1", confirmPassword: "Abc1" })
    );
    expect(result.success).toBe(false);
  });

  it("rejects new password longer than 15 characters", () => {
    const result = ChangePasswordSchema.safeParse(
      validChangePassword({
        newPassword: "Abcdefghijklmn1X",
        confirmPassword: "Abcdefghijklmn1X",
      })
    );
    expect(result.success).toBe(false);
  });

  it("rejects new password without uppercase letter", () => {
    const result = ChangePasswordSchema.safeParse(
      validChangePassword({
        newPassword: "alllower1",
        confirmPassword: "alllower1",
      })
    );
    expect(result.success).toBe(false);
  });

  it("rejects new password without a number", () => {
    const result = ChangePasswordSchema.safeParse(
      validChangePassword({
        newPassword: "NoNumbers",
        confirmPassword: "NoNumbers",
      })
    );
    expect(result.success).toBe(false);
  });

  it("rejects when passwords do not match", () => {
    const result = ChangePasswordSchema.safeParse(
      validChangePassword({ confirmPassword: "Different1" })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.issues.some((i) => i.path.includes("confirmPassword"))
      ).toBe(true);
    }
  });

  it("accepts exactly 8 character password", () => {
    const result = ChangePasswordSchema.safeParse(
      validChangePassword({
        newPassword: "Abcdefg1",
        confirmPassword: "Abcdefg1",
      })
    );
    expect(result.success).toBe(true);
  });

  it("accepts exactly 15 character password", () => {
    const result = ChangePasswordSchema.safeParse(
      validChangePassword({
        newPassword: "Abcdefghijkln1",
        confirmPassword: "Abcdefghijkln1",
      })
    );
    expect(result.success).toBe(true);
  });
});
