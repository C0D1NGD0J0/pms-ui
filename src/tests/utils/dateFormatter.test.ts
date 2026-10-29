import { toDateInputString } from "@utils/dateFormatter";

describe("toDateInputString", () => {
  // These run in the machine's timezone; west of UTC, new Date("2026-10-31")
  // is Oct 30 local — the shift these cases guard against.
  it("keeps a picked YYYY-MM-DD date as the same calendar day", () => {
    expect(toDateInputString("2026-10-31")).toBe("2026-10-31");
  });

  it("reads a UTC-midnight ISO date (how the API stores dates) as that calendar day", () => {
    expect(toDateInputString("2026-10-31T00:00:00.000Z")).toBe("2026-10-31");
    expect(toDateInputString("2026-10-31T00:00:00Z")).toBe("2026-10-31");
  });

  it("formats a Date in local time", () => {
    expect(toDateInputString(new Date(2026, 9, 31, 23, 30))).toBe("2026-10-31");
  });

  it("keeps the utc option for real timestamps", () => {
    expect(toDateInputString("2026-10-31T12:00:00.000Z", { utc: true })).toBe(
      "2026-10-31"
    );
  });
});
