import { InspectionStatus } from "@interfaces/inspection.interface";

/**
 * Extracted from useInspectionDetailLogic.ts — the derived boolean:
 *
 *   const canRunAIAnalysis =
 *     inspection &&
 *     !inspection.aiAnalysis &&
 *     [InspectionStatus.SUBMITTED, InspectionStatus.DISPUTED].includes(inspection.status);
 */
function canRunAIAnalysis(
  inspection: { aiAnalysis?: unknown; status: InspectionStatus } | null
): boolean {
  return !!(
    inspection &&
    !inspection.aiAnalysis &&
    [InspectionStatus.SUBMITTED, InspectionStatus.DISPUTED].includes(
      inspection.status
    )
  );
}

describe("canRunAIAnalysis", () => {
  it("returns true when aiAnalysis is falsy and status is SUBMITTED", () => {
    expect(
      canRunAIAnalysis({
        aiAnalysis: undefined,
        status: InspectionStatus.SUBMITTED,
      })
    ).toBe(true);
  });

  it("returns true when aiAnalysis is falsy and status is DISPUTED", () => {
    expect(
      canRunAIAnalysis({
        aiAnalysis: undefined,
        status: InspectionStatus.DISPUTED,
      })
    ).toBe(true);
  });

  it("returns true when aiAnalysis is null and status is SUBMITTED", () => {
    expect(
      canRunAIAnalysis({ aiAnalysis: null, status: InspectionStatus.SUBMITTED })
    ).toBe(true);
  });

  it("returns false when aiAnalysis already exists", () => {
    expect(
      canRunAIAnalysis({
        aiAnalysis: { overallSummary: "Good condition", riskFlags: [] },
        status: InspectionStatus.SUBMITTED,
      })
    ).toBe(false);
  });

  it("returns false when aiAnalysis exists even for DISPUTED status", () => {
    expect(
      canRunAIAnalysis({
        aiAnalysis: { overallSummary: "Flagged", riskFlags: [] },
        status: InspectionStatus.DISPUTED,
      })
    ).toBe(false);
  });

  it("returns false when status is APPROVED (even without aiAnalysis)", () => {
    expect(
      canRunAIAnalysis({
        aiAnalysis: undefined,
        status: InspectionStatus.APPROVED,
      })
    ).toBe(false);
  });

  it("returns false when status is SCHEDULED", () => {
    expect(
      canRunAIAnalysis({
        aiAnalysis: undefined,
        status: InspectionStatus.SCHEDULED,
      })
    ).toBe(false);
  });

  it("returns false when status is IN_PROGRESS", () => {
    expect(
      canRunAIAnalysis({
        aiAnalysis: undefined,
        status: InspectionStatus.IN_PROGRESS,
      })
    ).toBe(false);
  });

  it("returns false when status is PENDING_REVIEW", () => {
    expect(
      canRunAIAnalysis({
        aiAnalysis: undefined,
        status: InspectionStatus.PENDING_REVIEW,
      })
    ).toBe(false);
  });

  it("returns false when status is CANCELLED", () => {
    expect(
      canRunAIAnalysis({
        aiAnalysis: undefined,
        status: InspectionStatus.CANCELLED,
      })
    ).toBe(false);
  });

  it("returns false when inspection is null", () => {
    expect(canRunAIAnalysis(null)).toBe(false);
  });
});
