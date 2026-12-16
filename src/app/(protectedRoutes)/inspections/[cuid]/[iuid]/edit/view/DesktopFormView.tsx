import React from "react";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { SidebarLayout } from "@components/SidebarLayout";
import { TimelineItem } from "@components/Timeline/Timeline";
import {
  ConditionRating,
  IInspectionRoom,
  IInspection,
} from "@interfaces/inspection.interface";
import {
  CustomDropdown,
  RichTextArea,
  FormField,
  FormLabel,
  Button,
} from "@components/FormElements";
import {
  CONDITION_RATING_OPTIONS,
  getOverallConditionLabel,
  InspectionOverviewBar,
  InspectionInfoSidebar,
  RoomListSidebar,
  RoomDetailCard,
} from "@components/Inspection";

interface DesktopFormViewProps {
  isReadOnly: boolean;
  inspection?: IInspection;
  rooms: IInspectionRoom[];
  activeRoom: IInspectionRoom | undefined;
  activeRoomIndex: number;
  completedCount: number;
  canSubmit: boolean;
  roomsMissingNotes: IInspectionRoom[];
  roomsMissingPhotos: IInspectionRoom[];
  totalPhotos: number;
  timelineItems: TimelineItem[];
  overallCondition: string;
  overallNotes: string;
  handleRoomConditionChange: (condition: ConditionRating) => void;
  handleItemConditionChange: (
    itemIndex: number,
    condition: ConditionRating
  ) => void;
  handleNotesChange: (notes: string) => void;
  handleFilesChange: (files: File | File[] | null) => void;
  handleRemoveMedia: (mediaIndex: number) => void;
  handleSelectRoom: (index: number) => void;
  handlePrev: () => void;
  handleNext: () => void;
  handleSaveDraft: () => void;
  handleSubmit: () => void;
  isSavingDraft: boolean;
  isSubmitting: boolean;
  setOverallCondition: (value: string) => void;
  setOverallNotes: (value: string) => void;
}

export function DesktopFormView({
  isReadOnly,
  inspection,
  rooms,
  activeRoom,
  activeRoomIndex,
  completedCount,
  canSubmit,
  roomsMissingNotes,
  roomsMissingPhotos,
  totalPhotos,
  timelineItems,
  overallCondition,
  overallNotes,
  handleRoomConditionChange,
  handleItemConditionChange,
  handleNotesChange,
  handleFilesChange,
  handleRemoveMedia,
  handleSelectRoom,
  handlePrev,
  handleNext,
  handleSaveDraft,
  handleSubmit,
  isSavingDraft,
  isSubmitting,
  setOverallCondition,
  setOverallNotes,
}: DesktopFormViewProps) {
  return (
    <>
      <InspectionOverviewBar
        roomsCount={rooms.length}
        itemsRated={completedCount}
        overallConditionLabel={getOverallConditionLabel(overallCondition)}
        photosCount={totalPhotos}
      />

      <SidebarLayout
        stackBelow="md"
        sidebar={
          <div className="inspection-detail-layout__sidebar">
            <InspectionInfoSidebar
              inspection={inspection!}
              timelineItems={timelineItems}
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
              extraItem={{
                label: "Overall Assessment",
                icon: <Icon name="bx-bar-chart-alt-2" size={14} />,
                status: overallCondition
                  ? CONDITION_RATING_OPTIONS.find(
                      (o) => o.value === overallCondition
                    )?.label
                  : completedCount === rooms.length
                    ? "Required"
                    : "Not rated",
                index: rooms.length,
              }}
            />

            {activeRoomIndex < rooms.length && activeRoom ? (
              <RoomDetailCard
                room={activeRoom}
                index={activeRoomIndex}
                total={rooms.length}
                onPrev={handlePrev}
                onNext={handleNext}
                readOnly={isReadOnly}
                onRoomConditionChange={handleRoomConditionChange}
                onItemConditionChange={handleItemConditionChange}
                onNotesChange={handleNotesChange}
                onFilesChange={handleFilesChange}
                onRemoveMedia={handleRemoveMedia}
              />
            ) : (
              <div className="inspection-room-detail">
                <div className="inspection-room-detail__header">
                  <h3 className="inspection-room-detail__title">
                    <Icon name="bx-bar-chart-alt-2" size={20} />
                    Overall Assessment
                  </h3>
                </div>
                <div className="inspection-room-detail__body">
                  <div className="inspection-form-row">
                    <FormField>
                      <FormLabel
                        htmlFor="overall-condition"
                        label="Overall Condition"
                        required={completedCount === rooms.length}
                      />
                      <CustomDropdown
                        id="overall-condition"
                        options={CONDITION_RATING_OPTIONS}
                        value={overallCondition}
                        onChange={setOverallCondition}
                        placeholder="Select overall condition..."
                        disabled={isReadOnly}
                      />
                    </FormField>
                  </div>
                  <FormField>
                    <FormLabel htmlFor="overall-notes" label="Overall Notes" />
                    <RichTextArea
                      id="overall-notes"
                      name="overallNotes"
                      value={overallNotes}
                      onChange={(e) => setOverallNotes(e.target.value)}
                      placeholder="Add overall assessment notes..."
                      disabled={isReadOnly}
                    />
                  </FormField>
                </div>
              </div>
            )}
          </div>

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

          {!isReadOnly && (
            <div className="form-actions">
              <Button
                label="Save Draft"
                className="btn btn-secondary"
                onClick={handleSaveDraft}
                disabled={isSubmitting}
                loading={isSavingDraft}
              />
              <Button
                label="Submit Inspection"
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={!canSubmit || isSavingDraft}
                loading={isSubmitting}
              />
            </div>
          )}
        </div>
      </SidebarLayout>
    </>
  );
}
