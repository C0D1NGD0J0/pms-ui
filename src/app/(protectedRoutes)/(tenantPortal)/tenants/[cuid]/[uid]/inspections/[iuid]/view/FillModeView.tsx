import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { Button } from "@components/FormElements";
import { SidebarLayout } from "@components/SidebarLayout";
import { TimelineItem } from "@components/Timeline/Timeline";
import {
  ConditionRating,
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
  RoomPillStrip,
  getUnitNumber,
} from "@components/Inspection";

import { RoomNotesPanel } from "./RoomNotesPanel";
import type { TenantInspectionMode } from "../hooks";
import { InspectionPageShell } from "./InspectionPageShell";

interface FillModeViewProps {
  cuid: string;
  uid: string;
  iuid: string;
  mode: TenantInspectionMode;
  inspection: IInspection;
  isMobile: boolean;
  activeRoom?: IInspectionRoom;
  activeRoomIndex: number;
  itemsRated: number;
  totalPhotos: number;
  timelineItems: TimelineItem[];
  rooms: IInspectionRoom[];
  canSubmit: boolean;
  roomsMissingNotes: IInspectionRoom[];
  roomsMissingPhotos: IInspectionRoom[];
  overallCondition: string;
  handleSelectRoom: (index: number) => void;
  handlePrev: () => void;
  handleNext: () => void;
  handleBack: () => void;
  handleRoomConditionChange: (condition: ConditionRating) => void;
  handleItemConditionChange: (
    itemIndex: number,
    condition: ConditionRating
  ) => void;
  handleNotesChange: (notes: string) => void;
  handleFilesChange: (files: File | File[] | null) => void;
  handleRemoveMedia: (mediaIndex: number) => void;
  handleSaveDraft: () => void;
  handleSubmitMoveIn: () => void;
  isSavingDraft: boolean;
  isSubmittingInspection: boolean;
  handleAddNote: (note: string, onSuccess?: () => void) => void;
  isAddingNote: boolean;
}

export function FillModeView({
  cuid,
  uid,
  iuid,
  mode,
  inspection,
  isMobile,
  activeRoom,
  activeRoomIndex,
  itemsRated,
  totalPhotos,
  timelineItems,
  rooms,
  canSubmit,
  roomsMissingNotes,
  roomsMissingPhotos,
  overallCondition,
  handleSelectRoom,
  handlePrev,
  handleNext,
  handleBack,
  handleRoomConditionChange,
  handleItemConditionChange,
  handleNotesChange,
  handleFilesChange,
  handleRemoveMedia,
  handleSaveDraft,
  handleSubmitMoveIn,
  isSavingDraft,
  isSubmittingInspection,
  handleAddNote,
  isAddingNote,
}: FillModeViewProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const typeLabel = INSPECTION_TYPE_LABELS[inspection.type] || inspection.type;
  const subtitle = `${typeLabel} \u00B7 ${getPropertyTitle(inspection)}, Unit ${getUnitNumber(inspection)}`;

  const overallConditionLabel = getOverallConditionLabel(overallCondition);
  const isMutating = isSavingDraft || isSubmittingInspection;

  const notesExtraPill = {
    label: "Notes",
    icon: <Icon name="bx-note" size={12} />,
    index: rooms.length,
  };

  const notesExtraItem = {
    label: "Notes",
    icon: <Icon name="bx-note" size={14} />,
    status: `${inspection.notes?.length || 0}`,
    index: rooms.length,
  };

  return (
    <InspectionPageShell
      cuid={cuid}
      uid={uid}
      iuid={iuid}
      title={`${typeLabel} Inspection`}
      subtitle={subtitle}
      isMobile={isMobile}
      handleBack={handleBack}
      isBackDisabled={isMutating}
    >
      {!bannerDismissed && (
        <Banner
          type="info"
          title={
            mode === "move_out_fill"
              ? "Document the condition of your unit before moving out. Rate each room and add photos as evidence."
              : "Walk through your new home room by room. Rate the condition of each item and add photos as evidence."
          }
          dismissible
          onDismiss={() => setBannerDismissed(true)}
        />
      )}

      {roomsMissingNotes.length > 0 && (
        <Banner
          type="warning"
          title="Notes required"
          description={
            roomsMissingNotes.length === 1
              ? `${roomsMissingNotes[0].name} has items rated Fair or Poor — please add notes.`
              : `${roomsMissingNotes.length} rooms have items rated Fair or Poor — please add notes: ${roomsMissingNotes.map((r) => r.name).join(", ")}.`
          }
          icon="bx-error"
        />
      )}

      {roomsMissingPhotos.length > 0 && (
        <Banner
          type="warning"
          title="Photos required"
          description={`Each room requires at least 1 photo. Rooms with damage need 2+. Missing: ${roomsMissingPhotos.map((r) => r.name).join(", ")}.`}
          icon="bx-camera"
        />
      )}

      {isMobile ? (
        <>
          <RoomPillStrip
            rooms={rooms}
            activeIndex={activeRoomIndex}
            onSelect={handleSelectRoom}
            extraPill={notesExtraPill}
          />

          {activeRoomIndex < rooms.length && activeRoom ? (
            <RoomDetailCard
              room={activeRoom}
              index={activeRoomIndex}
              total={rooms.length}
              onPrev={handlePrev}
              onNext={handleNext}
              onRoomConditionChange={handleRoomConditionChange}
              onItemConditionChange={handleItemConditionChange}
              onNotesChange={handleNotesChange}
              onFilesChange={handleFilesChange}
              onRemoveMedia={handleRemoveMedia}
            />
          ) : (
            <RoomNotesPanel
              inspection={inspection}
              onAddNote={handleAddNote}
              isSubmitting={isAddingNote}
            />
          )}

          <div className="inspection-mobile-footer">
            {activeRoomIndex > 0 ? (
              <Button
                label="Prev"
                className="btn btn-secondary"
                onClick={handlePrev}
                disabled={isMutating}
              />
            ) : (
              <span />
            )}
            {activeRoomIndex < rooms.length ? (
              <Button
                label="Next"
                className="btn btn-primary"
                onClick={handleNext}
                disabled={isMutating}
              />
            ) : (
              <Button
                label="Submit"
                className="btn btn-primary"
                onClick={handleSubmitMoveIn}
                disabled={!canSubmit || isMutating}
                loading={isSubmittingInspection}
              />
            )}
          </div>
        </>
      ) : (
        <>
          <InspectionOverviewBar
            roomsCount={rooms.length}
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
                  showTenantInfo={false}
                />
              </div>
            }
          >
            <div className="inspection-detail-layout__main">
              <div className="inspection-room-layout">
                <RoomListSidebar
                  rooms={rooms}
                  activeIndex={activeRoomIndex}
                  onSelect={handleSelectRoom}
                  extraItem={notesExtraItem}
                />

                {activeRoomIndex < rooms.length && activeRoom ? (
                  <RoomDetailCard
                    room={activeRoom}
                    index={activeRoomIndex}
                    total={rooms.length}
                    onPrev={handlePrev}
                    onNext={handleNext}
                    onRoomConditionChange={handleRoomConditionChange}
                    onItemConditionChange={handleItemConditionChange}
                    onNotesChange={handleNotesChange}
                    onFilesChange={handleFilesChange}
                    onRemoveMedia={handleRemoveMedia}
                  />
                ) : (
                  <RoomNotesPanel
                    inspection={inspection}
                    onAddNote={handleAddNote}
                    isSubmitting={isAddingNote}
                  />
                )}
              </div>

              <div className="form-actions">
                <Button
                  label="Save Draft"
                  className="btn btn-secondary"
                  onClick={handleSaveDraft}
                  disabled={isMutating}
                  loading={isSavingDraft}
                />
                <Button
                  label="Submit Inspection"
                  className="btn btn-primary"
                  onClick={handleSubmitMoveIn}
                  disabled={!canSubmit || isMutating}
                  loading={isSubmittingInspection}
                />
              </div>
            </div>
          </SidebarLayout>
        </>
      )}
    </InspectionPageShell>
  );
}
