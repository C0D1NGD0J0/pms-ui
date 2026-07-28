import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Panel } from "@components/Panel";
import { Banner } from "@components/Banner";
import { UseFormReturnType } from "@mantine/form";
import { PageHeader } from "@components/PageElements";
import { TimelineItem } from "@components/Timeline/Timeline";
import { TenantDisputeValues } from "@validations/inspection.validations";
import {
  CustomDropdown,
  RichTextArea,
  FormField,
  FormLabel,
  Button,
} from "@components/FormElements";
import {
  InspectionStatus,
  ConditionRating,
  IInspectionRoom,
  IInspection,
} from "@interfaces/inspection.interface";
import {
  CONDITION_RATING_OPTIONS,
  getOverallConditionLabel,
  INSPECTION_TYPE_LABELS,
  CONDITION_STATUS_BADGE,
  InspectionOverviewBar,
  InspectionInfoSidebar,
  getPropertyTitle,
  RoomListSidebar,
  RoomDetailCard,
  RoomPillStrip,
  getUnitNumber,
} from "@components/Inspection";

import type { TenantInspectionMode } from "../hooks";

interface TenantInspectionDetailViewProps {
  // Common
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

  // Move-in fill
  rooms: IInspectionRoom[];
  allRoomsDone: boolean;
  canSubmit: boolean;
  roomsMissingNotes: IInspectionRoom[];
  overallCondition: string;
  overallNotes: string;
  handleRoomConditionChange: (condition: ConditionRating) => void;
  handleItemConditionChange: (
    itemIndex: number,
    condition: ConditionRating
  ) => void;
  handleNotesChange: (notes: string) => void;
  handleFilesChange: (files: File | File[] | null) => void;
  handleSaveDraft: () => void;
  handleSubmitMoveIn: () => void;
  setOverallCondition: (value: string) => void;
  setOverallNotes: (value: string) => void;

  // Move-out review (Mantine form)
  disputeForm: UseFormReturnType<TenantDisputeValues>;
  canSubmitResponse: boolean;
  handleSubmitResponse: () => void;
}

function buildBreadcrumbs(cuid: string, uid: string, iuid: string) {
  return [
    { title: "Dashboard", href: `/tenants/${cuid}/${uid}/dashboard` },
    { title: "Inspections", href: `/tenants/${cuid}/${uid}/inspections` },
    { title: `#INS-${iuid}` },
  ];
}

export function TenantInspectionDetailView({
  cuid,
  uid,
  iuid,
  mode,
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
  rooms,
  allRoomsDone,
  canSubmit,
  roomsMissingNotes,
  overallCondition,
  overallNotes,
  handleRoomConditionChange,
  handleItemConditionChange,
  handleNotesChange,
  handleFilesChange,
  handleSaveDraft,
  handleSubmitMoveIn,
  setOverallCondition,
  setOverallNotes,
  disputeForm,
  canSubmitResponse,
  handleSubmitResponse,
}: TenantInspectionDetailViewProps) {
  const typeLabel = INSPECTION_TYPE_LABELS[inspection.type] || inspection.type;
  const subtitle = `${typeLabel} \u00B7 ${getPropertyTitle(inspection)}, Unit ${getUnitNumber(inspection)}`;

  const [bannerDismissed, setBannerDismissed] = useState(false);

  const overallConditionLabel = getOverallConditionLabel(
    mode === "move_in_fill" ? overallCondition : inspection.overallCondition
  );

  const headerActions = (
    <Button
      label="Back"
      className="btn btn-outline"
      icon={<Icon name="bx-arrow-back" />}
      onClick={handleBack}
    />
  );

  const breadcrumbs = buildBreadcrumbs(cuid, uid, iuid);

  // ─── Move-In Fill-Out Mode ───────────────────────────────────────────
  if (mode === "move_in_fill") {
    return (
      <div className="page-container">
        <div className="page inspection-detail resource-form">
          <PageHeader
            title={`${typeLabel} Inspection`}
            subtitle={subtitle}
            headerBtn={headerActions}
            breadcrumbItems={breadcrumbs}
            withBreadcrumb={!isMobile}
          />

          {!bannerDismissed && (
            <Banner
              type="info"
              title="Walk through your new home room by room. Rate the condition of each item and add photos as evidence."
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

          {isMobile ? (
            <>
              <RoomPillStrip
                rooms={rooms}
                activeIndex={activeRoomIndex}
                onSelect={handleSelectRoom}
                extraPill={{
                  label: "Overall",
                  icon: <Icon name="bx-bar-chart-alt-2" size={12} />,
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
                    <FormField>
                      <FormLabel
                        htmlFor="mobile-overall-condition"
                        label="Overall Condition"
                        required={allRoomsDone}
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
                      <RichTextArea
                        id="mobile-overall-notes"
                        name="overallNotes"
                        value={overallNotes}
                        onChange={(e) => setOverallNotes(e.target.value)}
                        placeholder="Add overall assessment notes..."
                      />
                    </FormField>
                  </div>
                </div>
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
                {activeRoomIndex < rooms.length ? (
                  <Button
                    label="Next"
                    className="btn btn-primary"
                    onClick={handleNext}
                  />
                ) : (
                  <Button
                    label="Submit"
                    className="btn btn-primary"
                    onClick={handleSubmitMoveIn}
                    disabled={!canSubmit}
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

              <div className="inspection-detail-layout">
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
                          : allRoomsDone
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
                                required={allRoomsDone}
                              />
                              <CustomDropdown
                                id="overall-condition"
                                options={CONDITION_RATING_OPTIONS}
                                value={overallCondition}
                                onChange={setOverallCondition}
                                placeholder="Select overall condition..."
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
                            />
                          </FormField>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="form-actions">
                    <Button
                      label="Save Draft"
                      className="btn btn-secondary"
                      onClick={handleSaveDraft}
                    />
                    <Button
                      label="Submit Inspection"
                      className="btn btn-primary"
                      onClick={handleSubmitMoveIn}
                      disabled={!canSubmit}
                    />
                  </div>
                </div>

                <div className="inspection-detail-layout__sidebar">
                  <InspectionInfoSidebar
                    inspection={inspection}
                    timelineItems={timelineItems}
                    showTenantInfo={false}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // ─── Move-Out Review Mode ────────────────────────────────────────────
  if (mode === "move_out_review") {
    const conditionBadge = inspection.overallCondition
      ? CONDITION_STATUS_BADGE[inspection.overallCondition]
      : null;

    return (
      <div className="page-container">
        <div className="page inspection-detail resource-form">
          <PageHeader
            title={`Inspection #INS-${iuid}`}
            subtitle={subtitle}
            headerBtn={headerActions}
            breadcrumbItems={breadcrumbs}
            withBreadcrumb={!isMobile}
          />

          {!bannerDismissed && (
            <Banner
              type="warning"
              title="Your property manager has completed this inspection. Review the findings below and submit your response."
              dismissible
              onDismiss={() => setBannerDismissed(true)}
            />
          )}

          <InspectionOverviewBar
            roomsCount={displayRooms.length}
            itemsRated={itemsRated}
            overallConditionLabel={overallConditionLabel}
            photosCount={totalPhotos}
          />

          <div className="inspection-detail-layout">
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

              {(inspection.overallCondition || inspection.overallNotes) && (
                <Panel>
                  <h4 className="inspection-panel-header">
                    <Icon name="bx-bar-chart-alt-2" /> PM&#8217;s Overall
                    Assessment
                  </h4>
                  {conditionBadge && (
                    <div className="inspection-room-detail__condition-row">
                      <span className="inspection-room-detail__condition-label">
                        Overall Condition:
                      </span>
                      <span>{conditionBadge.label}</span>
                    </div>
                  )}
                  {inspection.overallNotes?.text && (
                    <p className="inspection-overall-notes">
                      {inspection.overallNotes.text}
                    </p>
                  )}
                </Panel>
              )}

              <Panel>
                <h4 className="inspection-panel-header">
                  <Icon name="bx-message-square-edit" /> Your Response
                </h4>
                <div className="tenant-inspection-response">
                  <button
                    type="button"
                    className={`tenant-inspection-response__option ${disputeForm.values.responseType === "acknowledge" ? "tenant-inspection-response__option--selected" : ""}`}
                    onClick={() =>
                      disputeForm.setFieldValue("responseType", "acknowledge")
                    }
                  >
                    <Icon name="bx-check-circle" />
                    <span>I acknowledge these findings</span>
                  </button>

                  <button
                    type="button"
                    className={`tenant-inspection-response__option ${disputeForm.values.responseType === "dispute" ? "tenant-inspection-response__option--selected tenant-inspection-response__option--dispute" : ""}`}
                    onClick={() =>
                      disputeForm.setFieldValue("responseType", "dispute")
                    }
                  >
                    <Icon name="bx-error-circle" />
                    <span>I wish to dispute these findings</span>
                  </button>

                  {disputeForm.values.responseType === "dispute" && (
                    <div className="tenant-inspection-response__dispute-form">
                      <FormField>
                        <FormLabel
                          htmlFor="dispute-notes"
                          label="Dispute Notes"
                          required
                        />
                        <RichTextArea
                          id="dispute-notes"
                          name="disputeNotes"
                          value={disputeForm.values.disputeNotes || ""}
                          onChange={(e) =>
                            disputeForm.setFieldValue(
                              "disputeNotes",
                              e.target.value
                            )
                          }
                          placeholder="Describe why you disagree with the inspection findings..."
                          maxLength={2000}
                        />
                        {disputeForm.errors.disputeNotes && (
                          <span className="tenant-inspection-response__error">
                            {disputeForm.errors.disputeNotes}
                          </span>
                        )}
                      </FormField>
                    </div>
                  )}

                  <div className="form-actions">
                    <Button
                      label="Submit Response"
                      className="btn btn-primary"
                      onClick={handleSubmitResponse}
                      disabled={!canSubmitResponse}
                      icon={<Icon name="bx-send" />}
                    />
                  </div>
                </div>
              </Panel>
            </div>

            <div className="inspection-detail-layout__sidebar">
              <InspectionInfoSidebar
                inspection={inspection}
                timelineItems={timelineItems}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Read-Only Mode ──────────────────────────────────────────────────
  return (
    <div className="page-container">
      <div className="page inspection-detail resource-form">
        <PageHeader
          title={`Inspection #INS-${iuid}`}
          subtitle={subtitle}
          headerBtn={headerActions}
          breadcrumbItems={breadcrumbs}
          withBreadcrumb={!isMobile}
        />

        <InspectionOverviewBar
          roomsCount={displayRooms.length}
          itemsRated={itemsRated}
          overallConditionLabel={overallConditionLabel}
          photosCount={totalPhotos}
        />

        <div className="inspection-detail-layout">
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
                <Panel>
                  <h4 className="inspection-panel-header">
                    <Icon name="bx-error-circle" /> Dispute
                  </h4>
                  <p className="inspection-dispute-text">
                    {inspection.disputeNotes.text}
                  </p>
                </Panel>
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

          <div className="inspection-detail-layout__sidebar">
            <InspectionInfoSidebar
              inspection={inspection}
              timelineItems={timelineItems}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
