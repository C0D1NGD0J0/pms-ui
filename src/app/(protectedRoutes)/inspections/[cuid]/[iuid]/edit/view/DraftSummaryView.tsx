import React from "react";
import { Icon } from "@components/Icon";
import { SidebarLayout } from "@components/SidebarLayout";
import { TimelineItem } from "@components/Timeline/Timeline";
import { ConditionRating, IInspection } from "@interfaces/inspection.interface";
import {
  getOverallConditionLabel,
  InspectionOverviewBar,
  InspectionInfoSidebar,
  getTenantName,
} from "@components/Inspection";

interface DraftSummaryViewProps {
  inspection: IInspection;
  timelineItems: TimelineItem[];
}

export function DraftSummaryView({
  inspection,
  timelineItems,
}: DraftSummaryViewProps) {
  const completedRooms = inspection.rooms.filter(
    (r: {
      condition: ConditionRating;
      items: { condition: ConditionRating }[];
    }) =>
      r.condition !== ConditionRating.NA ||
      r.items.some((i) => i.condition !== ConditionRating.NA)
  ).length;

  const itemsRated = inspection.rooms.reduce(
    (sum: number, r: { items: { condition: ConditionRating }[] }) =>
      sum + r.items.filter((i) => i.condition !== ConditionRating.NA).length,
    0
  );

  const photosCount = inspection.rooms.reduce(
    (sum: number, r: { media?: unknown[] }) => sum + (r.media?.length || 0),
    0
  );

  const overallConditionLabel = getOverallConditionLabel(
    inspection.overallCondition
  );

  return (
    <>
      <InspectionOverviewBar
        roomsCount={inspection.rooms.length}
        itemsRated={itemsRated}
        overallConditionLabel={overallConditionLabel}
        photosCount={photosCount}
      />

      <SidebarLayout
        stackBelow="md"
        sidebar={
          <div className="inspection-detail-layout__sidebar">
            <InspectionInfoSidebar
              inspection={inspection}
              timelineItems={timelineItems}
            />
          </div>
        }
      >
        <div className="inspection-detail-layout__main">
          <div className="inspection-draft-summary">
            <div className="inspection-draft-summary__icon">
              <Icon name="bx-time-five" />
            </div>
            <h3 className="inspection-draft-summary__title">
              Tenant Inspection In Progress
            </h3>
            <p className="inspection-draft-summary__message">
              {getTenantName(inspection)} is completing this inspection. Full
              room details will be available once submitted.
            </p>
            <div className="inspection-draft-summary__progress">
              <span className="inspection-draft-summary__stat">
                <Icon name="bx-check-circle" />
                {completedRooms} / {inspection.rooms.length} rooms started
              </span>
              <span className="inspection-draft-summary__stat">
                <Icon name="bx-camera" />
                {photosCount} photos uploaded
              </span>
              <span className="inspection-draft-summary__stat">
                <Icon name="bx-note" />
                {inspection.notes?.length || 0} notes
              </span>
            </div>
          </div>
        </div>
      </SidebarLayout>
    </>
  );
}
