import React from "react";

import { CONDITION_RATING_OPTIONS } from "./constants";

interface InspectionOverviewBarProps {
  roomsCount: number;
  itemsRated: number;
  overallConditionLabel: string;
  photosCount: number;
}

export function InspectionOverviewBar({
  roomsCount,
  itemsRated,
  overallConditionLabel,
  photosCount,
}: InspectionOverviewBarProps) {
  return (
    <div className="inspection-overview-bar">
      <div className="inspection-overview-bar__item">
        <div className="inspection-overview-bar__value">{roomsCount}</div>
        <div className="inspection-overview-bar__label">Rooms</div>
      </div>
      <div className="inspection-overview-bar__item">
        <div className="inspection-overview-bar__value">{itemsRated}</div>
        <div className="inspection-overview-bar__label">Items Rated</div>
      </div>
      <div className="inspection-overview-bar__item">
        <div className="inspection-overview-bar__value">
          {overallConditionLabel}
        </div>
        <div className="inspection-overview-bar__label">Overall Condition</div>
      </div>
      <div className="inspection-overview-bar__item">
        <div className="inspection-overview-bar__value">{photosCount}</div>
        <div className="inspection-overview-bar__label">Photos</div>
      </div>
    </div>
  );
}

/**
 * Derive the overall condition display label from a ConditionRating value.
 * Accepts the raw string from `overallCondition` (or a CustomDropdown value).
 */
export function getOverallConditionLabel(
  overallCondition: string | undefined
): string {
  if (!overallCondition) return "Not Rated";
  return (
    CONDITION_RATING_OPTIONS.find((o) => o.value === overallCondition)?.label ||
    "Not Rated"
  );
}
