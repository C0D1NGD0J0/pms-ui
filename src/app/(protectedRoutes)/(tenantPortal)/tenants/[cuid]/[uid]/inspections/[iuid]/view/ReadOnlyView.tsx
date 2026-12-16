import React from "react";
import { Icon } from "@components/Icon";
import { Panel } from "@components/Panel";
import { Banner } from "@components/Banner";
import { formatDate } from "@utils/dateFormatter";
import { SidebarLayout } from "@components/SidebarLayout";
import { TimelineItem } from "@components/Timeline/Timeline";
import {
  InspectionStatus,
  IInspectionRoom,
  IInspection,
} from "@interfaces/inspection.interface";
import {
  getOverallConditionLabel,
  INSPECTION_TYPE_LABELS,
  InspectionOverviewBar,
  InspectionInfoSidebar,
  getPropertyTitle,
  RoomListSidebar,
  RoomDetailCard,
  getUnitNumber,
} from "@components/Inspection";

import { InspectionPageShell } from "./InspectionPageShell";

interface ReadOnlyViewProps {
  cuid: string;
  uid: string;
  iuid: string;
  inspection: IInspection;
  isMobile: boolean;
  activeRoom?: IInspectionRoom;
  activeRoomIndex: number;
  displayRooms: IInspectionRoom[];
  itemsRated: number;
  totalPhotos: number;
  timelineItems: TimelineItem[];
  handleSelectRoom: (index: number) => void;
  handlePrev: () => void;
  handleNext: () => void;
  handleBack: () => void;
}

export function ReadOnlyView({
  cuid,
  uid,
  iuid,
  inspection,
  isMobile,
  activeRoom,
  activeRoomIndex,
  displayRooms,
  itemsRated,
  totalPhotos,
  timelineItems,
  handleSelectRoom,
  handlePrev,
  handleNext,
  handleBack,
}: ReadOnlyViewProps) {
  const typeLabel = INSPECTION_TYPE_LABELS[inspection.type] || inspection.type;
  const subtitle = `${typeLabel} \u00B7 ${getPropertyTitle(inspection)}, Unit ${getUnitNumber(inspection)}`;

  const overallConditionLabel = getOverallConditionLabel(
    inspection.overallCondition
  );

  return (
    <InspectionPageShell
      cuid={cuid}
      uid={uid}
      iuid={iuid}
      title={`Inspection #INS-${iuid}`}
      subtitle={subtitle}
      isMobile={isMobile}
      handleBack={handleBack}
    >
      {inspection.status === InspectionStatus.SUBMITTED && (
        <Banner
          type="info"
          icon="bx-time-five"
          title="Submitted — Awaiting PM Review"
          description="Your inspection has been submitted. Your property manager will review the findings and provide their assessment."
        />
      )}

      <InspectionOverviewBar
        roomsCount={displayRooms.length}
        itemsRated={itemsRated}
        overallConditionLabel={overallConditionLabel}
        photosCount={totalPhotos}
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
          <div className="inspection-room-layout">
            <RoomListSidebar
              rooms={displayRooms}
              activeIndex={activeRoomIndex}
              onSelect={handleSelectRoom}
              readOnly
            />
            {activeRoom && (
              <RoomDetailCard
                room={activeRoom}
                index={activeRoomIndex}
                total={displayRooms.length}
                readOnly
                onPrev={handlePrev}
                onNext={handleNext}
              />
            )}
          </div>

          {inspection.status === InspectionStatus.DISPUTED &&
            inspection.disputeNotes && (
              <div className="inspection-dispute-card">
                <div className="inspection-dispute-card__header">
                  <Icon
                    name="bx-error-circle"
                    className="inspection-dispute-card__icon"
                  />
                  <h4 className="inspection-dispute-card__title">
                    Your Dispute
                  </h4>
                  <span className="inspection-dispute-card__date">
                    {formatDate(inspection.updatedAt, {
                      displayFormat: "shortMonth",
                    })}
                  </span>
                </div>
                <div className="inspection-dispute-card__body">
                  <p className="inspection-dispute-card__text">
                    {inspection.disputeNotes.text}
                  </p>
                </div>
              </div>
            )}

          {inspection.overallNotes?.text && (
            <Panel>
              <h4 className="inspection-panel-header">
                <Icon name="bx-note" /> Overall Notes
              </h4>
              <p className="inspection-overall-notes">
                {inspection.overallNotes.text}
              </p>
            </Panel>
          )}
        </div>
      </SidebarLayout>
    </InspectionPageShell>
  );
}
