import { canRunAIAnalysis } from "@components/Inspection";
import { InspectionStatus } from "@interfaces/inspection.interface";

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

  it("returns false when aiAnalysis already exists", () => {
    expect(
      canRunAIAnalysis({
        aiAnalysis: { overallSummary: "Good condition", riskFlags: [] },
        status: InspectionStatus.SUBMITTED,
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

  it("returns false when inspection is null", () => {
    expect(canRunAIAnalysis(null)).toBe(false);
  });
});
