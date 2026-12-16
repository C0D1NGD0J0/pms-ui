import { ConditionRating } from "@interfaces/inspection.interface";
import { getOverallConditionLabel } from "@components/Inspection/InspectionOverviewBar";

describe("getOverallConditionLabel", () => {
  it("returns label for each condition rating", () => {
    expect(getOverallConditionLabel(ConditionRating.EXCELLENT)).toBe(
      "Excellent"
    );
    expect(getOverallConditionLabel(ConditionRating.GOOD)).toBe("Good");
    expect(getOverallConditionLabel(ConditionRating.FAIR)).toBe("Fair");
    expect(getOverallConditionLabel(ConditionRating.POOR)).toBe("Poor");
    expect(getOverallConditionLabel(ConditionRating.NA)).toBe("N/A");
  });

  it("returns 'Not Rated' for undefined", () => {
    expect(getOverallConditionLabel(undefined)).toBe("Not Rated");
  });

  it("returns 'Not Rated' for unknown value", () => {
    expect(getOverallConditionLabel("unknown_value")).toBe("Not Rated");
  });
});
