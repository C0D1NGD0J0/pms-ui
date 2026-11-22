import { annualRentPeriodFor } from "@app/(protectedRoutes)/payments/[cuid]/hooks/useCreatePaymentTab";

describe("annualRentPeriodFor", () => {
  // Lease started 15 Mar 2026 (stored as UTC midnight)
  const start = "2026-03-15T00:00:00.000Z";

  it("bills the lease-year that starts on the anniversary", () => {
    expect(annualRentPeriodFor(start, new Date(2027, 2, 15))).toEqual({
      month: 3,
      year: 2027,
    });
    expect(annualRentPeriodFor(start, new Date(2027, 8, 1))).toEqual({
      month: 3,
      year: 2027,
    });
  });

  it("puts a due date before the anniversary in the lease-year that started last year", () => {
    expect(annualRentPeriodFor(start, new Date(2027, 2, 14))).toEqual({
      month: 3,
      year: 2026,
    });
    expect(annualRentPeriodFor(start, new Date(2027, 0, 10))).toEqual({
      month: 3,
      year: 2026,
    });
  });
});
