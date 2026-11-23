import { toDateInputString } from "@utils/dateFormatter";
import { leaseSchema } from "@validations/lease.validations";
import {
  SigningMethodEnum,
  PaymentMethodEnum,
  LeaseTypeEnum,
} from "@interfaces/lease.interface";

// ── Helpers ───────────────────────────────────────────────────────────────────

// Local calendar dates, as the form sends them. toISOString() would give the UTC date, which
// in the evening west of UTC is already tomorrow — "yesterday" would then be today.
function futureDateISO(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return toDateInputString(d);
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
          startDate: toDateInputString(yesterday),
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

// ── Yearly rent ───────────────────────────────────────────────────────────────

describe("leaseSchema — yearly rent", () => {
  const yearlyFees = (overrides: Record<string, unknown> = {}) => ({
    rentAmount: 100000,
    currency: "NGN",
    rentDueDay: 1,
    securityDeposit: 0,
    acceptedPaymentMethod: PaymentMethodEnum.BANK_TRANSFER,
    paymentFrequency: "annual",
    annualRentAmount: 1200000,
    ...overrides,
  });

  // Leases paid yearly run at least 12 months
  const fieldErrors = async (fees: Record<string, unknown>) => {
    const result = await leaseSchema.safeParseAsync(
      validLease({
        fees,
        duration: { startDate: futureDateISO(1), endDate: futureDateISO(400) },
      })
    );
    return result.success
      ? []
      : result.error.issues.map((i) => i.path.join("."));
  };

  it("accepts a yearly lease with an annual rent and bank transfer", async () => {
    expect(await fieldErrors(yearlyFees())).toEqual([]);
  });

  it("requires the annual rent on a yearly lease", async () => {
    expect(await fieldErrors(yearlyFees({ annualRentAmount: 0 }))).toContain(
      "fees.annualRentAmount"
    );
  });

  it("only allows a fixed late fee on a yearly lease", async () => {
    const errors = await fieldErrors(
      yearlyFees({
        lateFeeType: "percentage",
        lateFeePercentage: 5,
        lateFeeDays: 5,
      })
    );
    expect(errors).toContain("fees.lateFeeType");
  });

  it("does not ask monthly leases for an annual rent", async () => {
    expect(
      await fieldErrors(
        yearlyFees({ paymentFrequency: "monthly", annualRentAmount: undefined })
      )
    ).toEqual([]);
  });
});

// ── Leases paid yearly ───────────────────────────────────────────────────────

describe("leaseSchema — leases paid yearly", () => {
  const yearly = (
    duration: Record<string, string>,
    type = LeaseTypeEnum.FIXED_TERM
  ) =>
    validLease({
      type,
      duration,
      fees: {
        rentAmount: 1000,
        annualRentAmount: 12000,
        paymentFrequency: "annual",
        currency: "USD",
        rentDueDay: 1,
        securityDeposit: 500,
        acceptedPaymentMethod: PaymentMethodEnum.AUTO_DEBIT,
      },
    });

  const issuePaths = async (lease: unknown) => {
    const result = await leaseSchema.safeParseAsync(lease);
    return result.success
      ? []
      : result.error.issues.map((i) => i.path.join("."));
  };

  // Local calendar dates, the way the form sends them
  const startDate = futureDateISO(1);
  const plus = (years: number, days: number) => {
    const [y, m, d] = startDate.split("-").map(Number);
    const date = new Date(y + years, m - 1, d + days);
    return toDateInputString(date);
  };

  it("accepts a full year (ending the day before the anniversary)", async () => {
    expect(
      await issuePaths(yearly({ startDate, endDate: plus(1, -1) }))
    ).toEqual([]);
  });

  it("rejects a term shorter than 12 months", async () => {
    expect(
      await issuePaths(yearly({ startDate, endDate: plus(1, -2) }))
    ).toContain("duration.endDate");
  });

  it("rejects month-to-month", async () => {
    expect(
      await issuePaths(
        yearly({ startDate, endDate: plus(1, 0) }, LeaseTypeEnum.MONTH_TO_MONTH)
      )
    ).toContain("type");
  });
});
