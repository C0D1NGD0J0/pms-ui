import React from "react";
import { render, screen } from "@testing-library/react";
import { ConditionRating } from "@interfaces/inspection.interface";
import {
  getOverallConditionLabel,
  InspectionOverviewBar,
} from "@components/Inspection/InspectionOverviewBar";

describe("InspectionOverviewBar", () => {
  it("renders all four metric items", () => {
    render(
      <InspectionOverviewBar
        roomsCount={5}
        itemsRated={12}
        overallConditionLabel="Good"
        photosCount={8}
      />
    );

    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("Rooms")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Items Rated")).toBeInTheDocument();
    expect(screen.getByText("Good")).toBeInTheDocument();
    expect(screen.getByText("Overall Condition")).toBeInTheDocument();
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getByText("Photos")).toBeInTheDocument();
  });

  it("renders zero values correctly", () => {
    render(
      <InspectionOverviewBar
        roomsCount={0}
        itemsRated={0}
        overallConditionLabel="Not Rated"
        photosCount={0}
      />
    );

    const zeroes = screen.getAllByText("0");
    expect(zeroes).toHaveLength(3);
    expect(screen.getByText("Not Rated")).toBeInTheDocument();
  });

  it("has correct CSS class structure", () => {
    const { container } = render(
      <InspectionOverviewBar
        roomsCount={3}
        itemsRated={7}
        overallConditionLabel="Fair"
        photosCount={2}
      />
    );

    expect(
      container.querySelector(".inspection-overview-bar")
    ).toBeInTheDocument();

    const items = container.querySelectorAll(".inspection-overview-bar__item");
    expect(items).toHaveLength(4);

    expect(
      container.querySelectorAll(".inspection-overview-bar__value")
    ).toHaveLength(4);
    expect(
      container.querySelectorAll(".inspection-overview-bar__label")
    ).toHaveLength(4);
  });
});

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
