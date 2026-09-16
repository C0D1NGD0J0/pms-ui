import { REPORT_SECTIONS } from "@interfaces/report.interface";
import {
  generateReportSchema,
  scheduleSchema,
} from "@validations/report.validations";

function validGeneratePayload(overrides: Record<string, unknown> = {}) {
  return {
    period: "last_30_days",
    propertyId: "prop-123",
    sections: [...REPORT_SECTIONS],
    emailRecipients: [],
    ...overrides,
  };
}

describe("generateReportSchema", () => {
  it("passes with a valid payload", () => {
    const result = generateReportSchema.safeParse(validGeneratePayload());
    expect(result.success).toBe(true);
  });

  it("requires dates for custom period", () => {
    const noStart = generateReportSchema.safeParse(
      validGeneratePayload({ period: "custom", endDate: "2026-08-01" })
    );
    const noEnd = generateReportSchema.safeParse(
      validGeneratePayload({ period: "custom", startDate: "2026-07-01" })
    );
    const reversed = generateReportSchema.safeParse(
      validGeneratePayload({
        period: "custom",
        startDate: "2026-08-01",
        endDate: "2026-07-01",
      })
    );
    expect(noStart.success).toBe(false);
    expect(noEnd.success).toBe(false);
    expect(reversed.success).toBe(false);
  });

  it("rejects empty sections and too many email recipients", () => {
    const emptySections = generateReportSchema.safeParse(
      validGeneratePayload({ sections: [] })
    );
    const tooManyEmails = generateReportSchema.safeParse(
      validGeneratePayload({
        emailRecipients: Array.from({ length: 11 }, (_, i) => `u${i}@test.com`),
      })
    );
    expect(emptySections.success).toBe(false);
    expect(tooManyEmails.success).toBe(false);
  });
});

describe("scheduleSchema", () => {
  it("passes with a valid payload and defaults isActive", () => {
    const result = scheduleSchema.safeParse({
      frequency: "monthly",
      propertyId: "prop-123",
      sections: [...REPORT_SECTIONS],
      emailRecipients: [],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isActive).toBe(true);
    }
  });

  it("rejects invalid frequency and empty sections", () => {
    const badFreq = scheduleSchema.safeParse({
      frequency: "weekly",
      sections: [...REPORT_SECTIONS],
    });
    const emptySections = scheduleSchema.safeParse({
      frequency: "quarterly",
      sections: [],
    });
    expect(badFreq.success).toBe(false);
    expect(emptySections.success).toBe(false);
  });
});
