import React from "react";
import { Panel } from "@components/Panel";
import {
  ConditionRating,
  IInspectionRoom,
} from "@interfaces/inspection.interface";
import {
  CONDITION_RATING_OPTIONS,
  RoomDetailCard,
  RoomPillStrip,
} from "@components/Inspection";
import {
  CustomDropdown,
  FormField,
  FormLabel,
  TextArea,
  Button,
} from "@components/FormElements";

interface MobileFormViewProps {
  isReadOnly: boolean;
  rooms: IInspectionRoom[];
  activeRoom: IInspectionRoom | undefined;
  activeRoomIndex: number;
  allRoomsDone: boolean;
  canSubmit: boolean;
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
  handleSubmit: () => void;
  isSavingDraft: boolean;
  isSubmitting: boolean;
  setOverallCondition: (value: string) => void;
  setOverallNotes: (value: string) => void;
}

export function MobileFormView({
  isReadOnly,
  rooms,
  activeRoom,
  activeRoomIndex,
  allRoomsDone,
  canSubmit,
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
  handleSubmit,
  isSavingDraft,
  isSubmitting,
  setOverallCondition,
  setOverallNotes,
}: MobileFormViewProps) {
  return (
    <>
      <RoomPillStrip
        rooms={rooms}
        activeIndex={activeRoomIndex}
        onSelect={handleSelectRoom}
      />

      {activeRoomIndex < rooms.length && activeRoom ? (
        <RoomDetailCard
          room={activeRoom}
          index={activeRoomIndex}
          total={rooms.length}
          readOnly={isReadOnly}
          onPrev={handlePrev}
          onNext={handleNext}
          onRoomConditionChange={handleRoomConditionChange}
          onItemConditionChange={handleItemConditionChange}
          onNotesChange={handleNotesChange}
          onFilesChange={handleFilesChange}
          onRemoveMedia={handleRemoveMedia}
        />
      ) : (
        <Panel header={{ title: "Overall Assessment" }}>
          <FormField>
            <FormLabel
              htmlFor="mobile-overall-condition"
              label="Overall Condition"
            />
            <CustomDropdown
              id="mobile-overall-condition"
              options={CONDITION_RATING_OPTIONS}
              value={overallCondition}
              onChange={setOverallCondition}
              placeholder="Select overall condition..."
              disabled={isReadOnly}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="mobile-overall-notes" label="Overall Notes" />
            <TextArea
              id="mobile-overall-notes"
              name="overallNotes"
              value={overallNotes}
              onChange={(e) => setOverallNotes(e.target.value)}
              placeholder="Add overall assessment notes..."
              rows={4}
              disabled={isReadOnly}
            />
          </FormField>
        </Panel>
      )}

      {allRoomsDone && activeRoomIndex < rooms.length && (
        <Panel header={{ title: "All rooms complete" }}>
          <FormField>
            <FormLabel
              htmlFor="mobile-overall-condition"
              label="Overall Condition"
            />
            <CustomDropdown
              id="mobile-overall-condition"
              options={CONDITION_RATING_OPTIONS}
              value={overallCondition}
              onChange={setOverallCondition}
              placeholder="Select overall condition..."
              disabled={isReadOnly}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="mobile-overall-notes" label="Overall Notes" />
            <TextArea
              id="mobile-overall-notes"
              name="overallNotes"
              value={overallNotes}
              onChange={(e) => setOverallNotes(e.target.value)}
              placeholder="Add overall assessment notes..."
              rows={4}
              disabled={isReadOnly}
            />
          </FormField>
        </Panel>
      )}

      <div className="inspection-mobile-footer">
        {activeRoomIndex > 0 ? (
          <Button
            label="Prev"
            className="btn btn-secondary"
            onClick={handlePrev}
          />
        ) : (
          <span />
        )}
        {activeRoomIndex < rooms.length - 1 ? (
          <Button
            label="Next"
            className="btn btn-primary"
            onClick={handleNext}
          />
        ) : !isReadOnly ? (
          <Button
            label="Submit"
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={!canSubmit || isSavingDraft}
            loading={isSubmitting}
          />
        ) : (
          <span />
        )}
      </div>
    </>
  );
}
