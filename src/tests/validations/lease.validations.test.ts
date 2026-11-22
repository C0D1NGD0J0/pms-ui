import { toDateInputString } from "@utils/dateFormatter";
import { leaseSchema } from "@validations/lease.validations";
import {
  SigningMethodEnum,
  PaymentMethodEnum,
  LeaseTypeEnum,
} from "@interfaces/lease.interface";

// ── Helpers ───────────────────────────────────────────────────────────────────

function futureDateISO(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

// Build a minimal valid lease payload. Override any field via `overrides`.
function validLease(overrides: Record<string, unknown> = {}) {
  return {
    property: { pid: "prop-1", hasUnits: false },
    tenantInfo: { uid: "tenant-1" },
    duration: {
      startDate: futureDateISO(1), // tomorrow
      endDate: futureDateISO(120), // 120 days out — satisfies 90-day minimum
      ...((overrides as any).duration ?? {}),
    },
    fees: {
      rentAmount: 1500,
      currency: "USD",
      rentDueDay: 1,
      securityDeposit: 500,
      acceptedPaymentMethod: PaymentMethodEnum.AUTO_DEBIT,
    },
    type: LeaseTypeEnum.FIXED_TERM,
    signingMethod: SigningMethodEnum.ELECTRONIC,
    ...overrides,
  };
}

// ── Move-in date constraint ───────────────────────────────────────────────────

describe("leaseSchema — move-in date", () => {
  it("passes when moveInDate equals startDate", async () => {
    const startDate = futureDateISO(1);
    const result = await leaseSchema.safeParseAsync(
      validLease({
        duration: {
          startDate,
          endDate: futureDateISO(120),
          moveInDate: startDate,
        },
      })
    );
    expect(result.success).toBe(true);
  });

  it("passes when moveInDate is after startDate", async () => {
    const result = await leaseSchema.safeParseAsync(
      validLease({
        duration: {
          startDate: futureDateISO(1),
          endDate: futureDateISO(120),
          moveInDate: futureDateISO(5),
        },
      })
    );
    expect(result.success).toBe(true);
  });

  it("passes when moveInDate is omitted", async () => {
    const result = await leaseSchema.safeParseAsync(validLease());
    expect(result.success).toBe(true);
  });

  it("fails when moveInDate is before startDate", async () => {
    const result = await leaseSchema.safeParseAsync(
      validLease({
        duration: {
          startDate: futureDateISO(10),
          endDate: futureDateISO(120),
          moveInDate: futureDateISO(5), // 5 days before startDate
        },
      })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("duration.moveInDate");
      const issue = result.error.issues.find(
        (i) => i.path.join(".") === "duration.moveInDate"
      );
      expect(issue?.message).toMatch(/before the lease start date/i);
    }
  });
});

// ── startDate / endDate constraints ──────────────────────────────────────────

describe("leaseSchema — start and end dates", () => {
  // Only fails west of UTC (e.g. Toronto), where "YYYY-MM-DD" parsed as UTC midnight
  // is the previous evening — the timezone Jest runs in decides whether this catches it
  it("accepts today as the start date", async () => {
    const result = await leaseSchema.safeParseAsync(
      validLease({
        duration: {
          startDate: toDateInputString(),
          endDate: futureDateISO(120),
        },
      })
    );
    expect(result.success).toBe(true);
  });

  it("fails when startDate is in the past", async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const result = await leaseSchema.safeParseAsync(
      validLease({
        duration: {
          startDate: yesterday.toISOString().slice(0, 10),
          endDate: futureDateISO(120),
        },
      })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("duration.startDate");
    }
  });

  it("fails when endDate is less than 90 days after startDate for fixed-term", async () => {
    const result = await leaseSchema.safeParseAsync(
      validLease({
        duration: {
          startDate: futureDateISO(1),
          endDate: futureDateISO(30), // only 29 days after startDate
        },
        type: LeaseTypeEnum.FIXED_TERM,
      })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("duration.endDate");
    }
  });

  it("fails when endDate is less than 1 month after startDate for month-to-month", async () => {
    const result = await leaseSchema.safeParseAsync(
      validLease({
        duration: {
          startDate: futureDateISO(1),
          endDate: futureDateISO(10),
        },
        type: LeaseTypeEnum.MONTH_TO_MONTH,
      })
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("duration.endDate");
    }
  });
});
