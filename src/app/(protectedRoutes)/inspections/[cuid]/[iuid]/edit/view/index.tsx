import React from "react";
import { Icon } from "@components/Icon";
import { Panel } from "@components/Panel";
import { Banner } from "@components/Banner";
import { PageHeader } from "@components/PageElements";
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
  TextArea,
  Button,
} from "@components/FormElements";
import {
  CONDITION_RATING_OPTIONS,
  getOverallConditionLabel,
  INSPECTION_TYPE_LABELS,
  InspectionOverviewBar,
  getPropertyTitle,
  RoomListSidebar,
  RoomDetailCard,
  RoomPillStrip,
  getUnitNumber,
  getTenantName,
} from "@components/Inspection";

interface InspectionFormViewProps {
  cuid: string;
  iuid: string;
  isMobile: boolean;
  isReadOnly: boolean;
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
  overallCondition: string;
  overallNotes: string;
  handleRoomConditionChange: (condition: ConditionRating) => void;
  handleItemConditionChange: (
    itemIndex: number,
    condition: ConditionRating
  ) => void;
  handleNotesChange: (notes: string) => void;
  handleFilesChange: (files: File | File[] | null) => void;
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
  isReadOnly,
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
  overallCondition,
  overallNotes,
  handleRoomConditionChange,
  handleItemConditionChange,
  handleNotesChange,
  handleFilesChange,
  handleSelectRoom,
  handlePrev,
  handleNext,
  handleSaveDraft,
  handleSubmit,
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
          headerBtn={
            <a
              href={`/inspections/${cuid}/${iuid}`}
              className="btn btn-outline"
            >
              <Icon name="bx-arrow-back" /> Back
            </a>
          }
        />

        <Banner
          type="info"
          title="Walk through each room and rate the condition of every item. Add photos as evidence."
        />

        {isMobile ? (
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
                  disabled={!canSubmit}
                />
              ) : (
                <span />
              )}
            </div>
          </>
        ) : (
          <>
            <InspectionOverviewBar
              roomsCount={rooms.length}
              itemsRated={completedCount}
              overallConditionLabel={getOverallConditionLabel(overallCondition)}
              photosCount={totalPhotos}
            />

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
                      <FormLabel
                        htmlFor="overall-notes"
                        label="Overall Notes"
                      />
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
                description={
                  roomsMissingPhotos.length === 1
                    ? `${roomsMissingPhotos[0].name} has damage — please upload at least 2 photos.`
                    : `${roomsMissingPhotos.length} rooms have damage — please upload at least 2 photos each: ${roomsMissingPhotos.map((r) => r.name).join(", ")}.`
                }
                icon="bx-camera"
              />
            )}

            {!isReadOnly && (
              <div className="form-actions inspection-form-actions">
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
            )}
          </>
        )}
      </div>
    </div>
  );
}
