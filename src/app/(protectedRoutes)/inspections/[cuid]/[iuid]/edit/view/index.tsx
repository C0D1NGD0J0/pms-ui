import { Panel } from "@components/Panel";
import { Banner } from "@components/Banner";
import React, { ChangeEvent, RefObject } from "react";
import { PageHeader } from "@components/PageElements";
import {
  ConditionRating,
  IInspectionRoom,
  InspectionType,
} from "@interfaces/inspection.interface";
import {
  CustomDropdown,
  FormField,
  FormLabel,
  TextArea,
  Button,
} from "@components/FormElements";
import {
  CONDITION_RATING_OPTIONS,
  INSPECTION_TYPE_LABELS,
  RoomListSidebar,
  RoomDetailCard,
  RoomPillStrip,
} from "@components/Inspection";

interface InspectionFormViewProps {
  cuid: string;
  iuid: string;
  isMobile: boolean;
  rooms: IInspectionRoom[];
  activeRoom: IInspectionRoom;
  activeRoomIndex: number;
  completedCount: number;
  allRoomsDone: boolean;
  canSubmit: boolean;
  roomsMissingNotes: IInspectionRoom[];
  totalPhotos: number;
  overallCondition: string;
  overallNotes: string;
  inspectionType: InspectionType;
  propertyTitle: string;
  unitNumber: string;
  tenantName: string;
  cameraInputRef: RefObject<HTMLInputElement | null>;
  galleryInputRef: RefObject<HTMLInputElement | null>;
  acceptAttr: string;
  handleRoomConditionChange: (condition: ConditionRating) => void;
  handleItemConditionChange: (
    itemIndex: number,
    condition: ConditionRating
  ) => void;
  handleNotesChange: (notes: string) => void;
  handleCameraClick: () => void;
  handleUploadClick: () => void;
  handleCameraCapture: (e: ChangeEvent<HTMLInputElement>) => void;
  handleSelectRoom: (index: number) => void;
  handlePrev: () => void;
  handleNext: () => void;
  handleSaveDraft: () => void;
  handleSubmit: () => void;
  setOverallCondition: (value: string) => void;
  setOverallNotes: (value: string) => void;
}

export function InspectionFormView({
  cuid,
  iuid,
  isMobile,
  rooms,
  activeRoom,
  activeRoomIndex,
  completedCount,
  allRoomsDone,
  canSubmit,
  roomsMissingNotes,
  totalPhotos,
  overallCondition,
  overallNotes,
  inspectionType,
  propertyTitle,
  unitNumber,
  tenantName,
  cameraInputRef,
  galleryInputRef,
  acceptAttr,
  handleRoomConditionChange,
  handleItemConditionChange,
  handleNotesChange,
  handleCameraClick,
  handleUploadClick,
  handleCameraCapture,
  handleSelectRoom,
  handlePrev,
  handleNext,
  handleSaveDraft,
  handleSubmit,
  setOverallCondition,
  setOverallNotes,
}: InspectionFormViewProps) {
  const typeLabel = INSPECTION_TYPE_LABELS[inspectionType] || inspectionType;
  const subtitle = `${propertyTitle}, ${unitNumber} \u00B7 Tenant: ${tenantName}`;

  return (
    <div className="page-container">
      <div className="page">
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
        />

        <Banner
          type="info"
          title="Walk through each room and rate the condition of every item. Add photos as evidence."
        />

        {/* Hidden file inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept={acceptAttr}
          capture="environment"
          onChange={handleCameraCapture}
          style={{ display: "none" }}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept={acceptAttr}
          multiple
          onChange={handleCameraCapture}
          style={{ display: "none" }}
        />

        {isMobile ? (
          <>
            <RoomPillStrip
              rooms={rooms}
              activeIndex={activeRoomIndex}
              onSelect={handleSelectRoom}
            />

            <RoomDetailCard
              room={activeRoom}
              index={activeRoomIndex}
              total={rooms.length}
              onPrev={handlePrev}
              onNext={handleNext}
              onRoomConditionChange={handleRoomConditionChange}
              onItemConditionChange={handleItemConditionChange}
              onNotesChange={handleNotesChange}
              onCameraClick={handleCameraClick}
              onUploadClick={handleUploadClick}
            />

            {allRoomsDone && (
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
                  />
                </FormField>
                <FormField>
                  <FormLabel
                    htmlFor="mobile-overall-notes"
                    label="Overall Notes"
                  />
                  <TextArea
                    id="mobile-overall-notes"
                    name="overallNotes"
                    value={overallNotes}
                    onChange={(e) => setOverallNotes(e.target.value)}
                    placeholder="Add overall assessment notes..."
                    rows={4}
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
              ) : (
                <Button
                  label="Submit"
                  className="btn btn-primary"
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                />
              )}
            </div>
          </>
        ) : (
          <>
            <div className="inspection-overview-bar">
              <div className="inspection-overview-bar__item">
                <div className="inspection-overview-bar__value">
                  {rooms.length}
                </div>
                <div className="inspection-overview-bar__label">Rooms</div>
              </div>
              <div className="inspection-overview-bar__item">
                <div className="inspection-overview-bar__value">
                  {completedCount}
                </div>
                <div className="inspection-overview-bar__label">Completed</div>
              </div>
              <div className="inspection-overview-bar__item">
                <div className="inspection-overview-bar__value">
                  {totalPhotos}
                </div>
                <div className="inspection-overview-bar__label">Photos</div>
              </div>
              <div className="inspection-overview-bar__item">
                <div className="inspection-overview-bar__value">
                  {overallCondition
                    ? CONDITION_RATING_OPTIONS.find(
                        (o) => o.value === overallCondition
                      )?.label || "-"
                    : "-"}
                </div>
                <div className="inspection-overview-bar__label">Overall</div>
              </div>
            </div>

            <div className="inspection-room-layout">
              <RoomListSidebar
                rooms={rooms}
                activeIndex={activeRoomIndex}
                onSelect={handleSelectRoom}
              />
              <RoomDetailCard
                room={activeRoom}
                index={activeRoomIndex}
                total={rooms.length}
                onPrev={handlePrev}
                onNext={handleNext}
                onRoomConditionChange={handleRoomConditionChange}
                onItemConditionChange={handleItemConditionChange}
                onNotesChange={handleNotesChange}
                onCameraClick={handleCameraClick}
                onUploadClick={handleUploadClick}
              />
            </div>

            <Panel header={{ title: "Overall Assessment" }}>
              <FormField>
                <FormLabel
                  htmlFor="overall-condition"
                  label="Overall Condition"
                />
                <CustomDropdown
                  id="overall-condition"
                  options={CONDITION_RATING_OPTIONS}
                  value={overallCondition}
                  onChange={setOverallCondition}
                  placeholder="Select overall condition..."
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="overall-notes" label="Overall Notes" />
                <TextArea
                  id="overall-notes"
                  name="overallNotes"
                  value={overallNotes}
                  onChange={(e) => setOverallNotes(e.target.value)}
                  placeholder="Add overall assessment notes..."
                  rows={4}
                />
              </FormField>
            </Panel>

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

            <div className="form-actions">
              <Button
                label="Save Draft"
                className="btn btn-secondary"
                onClick={handleSaveDraft}
              />
              <Button
                label="Submit Inspection"
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={!canSubmit}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
