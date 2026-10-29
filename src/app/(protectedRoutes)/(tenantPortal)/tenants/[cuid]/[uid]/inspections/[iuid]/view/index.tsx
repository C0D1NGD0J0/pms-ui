import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { TimelineItem } from "@components/Timeline/Timeline";
import { TenantDisputeValues } from "@validations/inspection.validations";
import {
  ConditionRating,
  IInspectionRoom,
  IInspection,
} from "@interfaces/inspection.interface";

import { FillModeView } from "./FillModeView";
import { ReadOnlyView } from "./ReadOnlyView";
import { ReviewModeView } from "./ReviewModeView";
import type { TenantInspectionMode } from "../hooks";

interface TenantInspectionDetailViewProps {
  cuid: string;
  uid: string;
  iuid: string;
  mode: TenantInspectionMode;
  inspection: IInspection;
  isLoading: boolean;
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
  rooms: IInspectionRoom[];
  canSubmit: boolean;
  roomsMissingNotes: IInspectionRoom[];
  roomsMissingPhotos: IInspectionRoom[];
  overallCondition: string;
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
  disputeForm: UseFormReturnType<TenantDisputeValues>;
  canSubmitResponse: boolean;
  handleSubmitResponse: () => void;
  isSubmittingResponse: boolean;
}

export function TenantInspectionDetailView(
  props: TenantInspectionDetailViewProps
) {
  const { mode } = props;

  if (mode === "move_in_fill" || mode === "move_out_fill") {
    return (
      <FillModeView
        cuid={props.cuid}
        uid={props.uid}
        iuid={props.iuid}
        mode={props.mode}
        inspection={props.inspection}
        isMobile={props.isMobile}
        activeRoom={props.activeRoom}
        activeRoomIndex={props.activeRoomIndex}
        itemsRated={props.itemsRated}
        totalPhotos={props.totalPhotos}
        timelineItems={props.timelineItems}
        rooms={props.rooms}
        canSubmit={props.canSubmit}
        roomsMissingNotes={props.roomsMissingNotes}
        roomsMissingPhotos={props.roomsMissingPhotos}
        overallCondition={props.overallCondition}
        handleSelectRoom={props.handleSelectRoom}
        handlePrev={props.handlePrev}
        handleNext={props.handleNext}
        handleBack={props.handleBack}
        handleRoomConditionChange={props.handleRoomConditionChange}
        handleItemConditionChange={props.handleItemConditionChange}
        handleNotesChange={props.handleNotesChange}
        handleFilesChange={props.handleFilesChange}
        handleRemoveMedia={props.handleRemoveMedia}
        handleSaveDraft={props.handleSaveDraft}
        handleSubmitMoveIn={props.handleSubmitMoveIn}
        isSavingDraft={props.isSavingDraft}
        isSubmittingInspection={props.isSubmittingInspection}
        handleAddNote={props.handleAddNote}
        isAddingNote={props.isAddingNote}
      />
    );
  }

  if (mode === "move_out_review") {
    return (
      <ReviewModeView
        cuid={props.cuid}
        uid={props.uid}
        iuid={props.iuid}
        inspection={props.inspection}
        isMobile={props.isMobile}
        activeRoom={props.activeRoom}
        activeRoomIndex={props.activeRoomIndex}
        displayRooms={props.displayRooms}
        itemsRated={props.itemsRated}
        totalPhotos={props.totalPhotos}
        timelineItems={props.timelineItems}
        handleSelectRoom={props.handleSelectRoom}
        handlePrev={props.handlePrev}
        handleNext={props.handleNext}
        handleBack={props.handleBack}
        disputeForm={props.disputeForm}
        canSubmitResponse={props.canSubmitResponse}
        handleSubmitResponse={props.handleSubmitResponse}
        isSubmittingResponse={props.isSubmittingResponse}
      />
    );
  }

  return (
    <ReadOnlyView
      cuid={props.cuid}
      uid={props.uid}
      iuid={props.iuid}
      inspection={props.inspection}
      isMobile={props.isMobile}
      activeRoom={props.activeRoom}
      activeRoomIndex={props.activeRoomIndex}
      displayRooms={props.displayRooms}
      itemsRated={props.itemsRated}
      totalPhotos={props.totalPhotos}
      timelineItems={props.timelineItems}
      handleSelectRoom={props.handleSelectRoom}
      handlePrev={props.handlePrev}
      handleNext={props.handleNext}
      handleBack={props.handleBack}
    />
  );
}
