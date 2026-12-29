import React from "react";
import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { PageHeader } from "@components/PageElements";
import { TimelineItem } from "@components/Timeline/Timeline";
import {
  ConditionRating,
  IInspectionRoom,
  IInspection,
} from "@interfaces/inspection.interface";
import {
  INSPECTION_TYPE_LABELS,
  getPropertyTitle,
  getUnitNumber,
  getTenantName,
} from "@components/Inspection";

import { MobileFormView } from "./MobileFormView";
import { DesktopFormView } from "./DesktopFormView";
import { DraftSummaryView } from "./DraftSummaryView";

interface InspectionFormViewProps {
  cuid: string;
  iuid: string;
  isMobile: boolean;
  isReadOnly: boolean;
  isTenantDraft: boolean;
  inspection?: IInspection;
  rooms: IInspectionRoom[];
  activeRoom: IInspectionRoom | undefined;
  activeRoomIndex: number;
  completedCount: number;
  allRoomsDone: boolean;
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

export function InspectionFormView({
  cuid,
  iuid,
  isMobile,
  isReadOnly,
  isTenantDraft,
  inspection,
  rooms,
  activeRoom,
  activeRoomIndex,
  completedCount,
  allRoomsDone,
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
}: InspectionFormViewProps) {
  const inspectionType = inspection?.type;
  const typeLabel = inspectionType
    ? INSPECTION_TYPE_LABELS[inspectionType] || inspectionType
    : "Inspection";
  const propertyTitle = inspection ? getPropertyTitle(inspection) : "";
  const unitNumber = inspection ? getUnitNumber(inspection) : "";
  const tenantName = inspection ? getTenantName(inspection) : "";
  const subtitle = `${propertyTitle}, ${unitNumber} \u00B7 Tenant: ${tenantName}`;

  const renderContent = () => {
    if (isTenantDraft && inspection) {
      return (
        <DraftSummaryView
          inspection={inspection}
          timelineItems={timelineItems}
        />
      );
    }

    if (isMobile) {
      return (
        <MobileFormView
          isReadOnly={isReadOnly}
          rooms={rooms}
          activeRoom={activeRoom}
          activeRoomIndex={activeRoomIndex}
          allRoomsDone={allRoomsDone}
          canSubmit={canSubmit}
          overallCondition={overallCondition}
          overallNotes={overallNotes}
          handleRoomConditionChange={handleRoomConditionChange}
          handleItemConditionChange={handleItemConditionChange}
          handleNotesChange={handleNotesChange}
          handleFilesChange={handleFilesChange}
          handleRemoveMedia={handleRemoveMedia}
          handleSelectRoom={handleSelectRoom}
          handlePrev={handlePrev}
          handleNext={handleNext}
          handleSubmit={handleSubmit}
          isSavingDraft={isSavingDraft}
          isSubmitting={isSubmitting}
          setOverallCondition={setOverallCondition}
          setOverallNotes={setOverallNotes}
        />
      );
    }

    return (
      <DesktopFormView
        isReadOnly={isReadOnly}
        inspection={inspection}
        rooms={rooms}
        activeRoom={activeRoom}
        activeRoomIndex={activeRoomIndex}
        completedCount={completedCount}
        canSubmit={canSubmit}
        roomsMissingNotes={roomsMissingNotes}
        roomsMissingPhotos={roomsMissingPhotos}
        totalPhotos={totalPhotos}
        timelineItems={timelineItems}
        overallCondition={overallCondition}
        overallNotes={overallNotes}
        handleRoomConditionChange={handleRoomConditionChange}
        handleItemConditionChange={handleItemConditionChange}
        handleNotesChange={handleNotesChange}
        handleFilesChange={handleFilesChange}
        handleRemoveMedia={handleRemoveMedia}
        handleSelectRoom={handleSelectRoom}
        handlePrev={handlePrev}
        handleNext={handleNext}
        handleSaveDraft={handleSaveDraft}
        handleSubmit={handleSubmit}
        isSavingDraft={isSavingDraft}
        isSubmitting={isSubmitting}
        setOverallCondition={setOverallCondition}
        setOverallNotes={setOverallNotes}
      />
    );
  };

  return (
    <div className="page-container">
      <div className="page inspection-detail">
        <PageHeader
          title={`${typeLabel} Inspection`}
          subtitle={subtitle}
          breadcrumbItems={[
            { title: "Dashboard", href: "/dashboard" },
            { title: "Inspections", href: `/inspections/${cuid}` },
            {
              title: `#INS-${iuid}`,
              href: `/inspections/${cuid}/${iuid}`,
            },
            { title: "Edit" },
          ]}
          headerBtn={
            <Link
              href={`/inspections/${cuid}/${iuid}`}
              className="btn btn-outline"
            >
              <Icon name="bx-arrow-back" /> Back
            </Link>
          }
        />

        {!isTenantDraft && (
          <Banner
            type="info"
            title="Walk through each room and rate the condition of every item. Add photos as evidence."
          />
        )}

        {renderContent()}
      </div>
    </div>
  );
}
