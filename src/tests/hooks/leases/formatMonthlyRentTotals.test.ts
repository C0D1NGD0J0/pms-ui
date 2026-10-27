import { formatMonthlyRentTotals } from "@app/(protectedRoutes)/leases/[cuid]/(leases)/hook/useLeasesListLogic";

describe("formatMonthlyRentTotals", () => {
  it("shows the total in the leases' currency", () => {
    expect(formatMonthlyRentTotals([{ currency: "CAD", total: 450000 }])).toBe(
      "C$4,500.00"
    );
  });

  it("keeps each currency separate, since they can't be added together", () => {
    expect(
      formatMonthlyRentTotals([
        { currency: "CAD", total: 450000 },
        { currency: "USD", total: 120000 },
      ])
    ).toBe("C$4,500.00 + $1,200.00");
  });

  it("shows a dash when there's no rent yet", () => {
    expect(formatMonthlyRentTotals([])).toBe("—");
    expect(formatMonthlyRentTotals(undefined)).toBe("—");
    expect(formatMonthlyRentTotals([{ currency: "CAD", total: 0 }])).toBe("—");
  });
});
