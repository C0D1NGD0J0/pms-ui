import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Panel } from "@components/Panel";
import { Banner } from "@components/Banner";
import { UseFormReturnType } from "@mantine/form";
import { centsToDollars } from "@utils/currencyMapper";
import { SidebarLayout } from "@components/SidebarLayout";
import { TimelineItem } from "@components/Timeline/Timeline";
import { TenantDisputeValues } from "@validations/inspection.validations";
import { IInspectionRoom, IInspection } from "@interfaces/inspection.interface";
import {
  RichTextArea,
  FormField,
  FormLabel,
  Button,
} from "@components/FormElements";
import {
  getOverallConditionLabel,
  INSPECTION_TYPE_LABELS,
  CONDITION_STATUS_BADGE,
  InspectionOverviewBar,
  InspectionInfoSidebar,
  getPropertyTitle,
  RoomListSidebar,
  RoomDetailCard,
  getUnitNumber,
} from "@components/Inspection";

import { InspectionPageShell } from "./InspectionPageShell";

interface ReviewModeViewProps {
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
  disputeForm: UseFormReturnType<TenantDisputeValues>;
  canSubmitResponse: boolean;
  handleSubmitResponse: () => void;
  isSubmittingResponse: boolean;
}

export function ReviewModeView({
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
  disputeForm,
  canSubmitResponse,
  handleSubmitResponse,
  isSubmittingResponse,
}: ReviewModeViewProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const typeLabel = INSPECTION_TYPE_LABELS[inspection.type] || inspection.type;
  const subtitle = `${typeLabel} \u00B7 ${getPropertyTitle(inspection)}, Unit ${getUnitNumber(inspection)}`;

  const overallConditionLabel = getOverallConditionLabel(
    inspection.overallCondition
  );

  const conditionBadge = inspection.overallCondition
    ? CONDITION_STATUS_BADGE[inspection.overallCondition]
    : null;

  return (
    <InspectionPageShell
      cuid={cuid}
      uid={uid}
      iuid={iuid}
      title={`Inspection #INS-${iuid}`}
      subtitle={subtitle}
      isMobile={isMobile}
      handleBack={handleBack}
      isBackDisabled={isSubmittingResponse}
    >
      {!bannerDismissed && (
        <Banner
          type="info"
          title="Your property manager has reviewed this inspection. Review the findings and refund decision below, then submit your response."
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

          {(inspection.overallCondition || inspection.overallNotes) && (
            <Panel>
              <h4 className="inspection-panel-header">
                <Icon name="bx-bar-chart-alt-2" /> Overall Assessment
              </h4>
              {conditionBadge && (
                <div className="inspection-room-detail__condition-row">
                  <span className="inspection-room-detail__condition-label">
                    Overall Condition:
                  </span>
                  <span>{conditionBadge.label}</span>
                </div>
              )}
              {inspection.overallNotes?.text ? (
                <p className="inspection-overall-notes">
                  {inspection.overallNotes.text}
                </p>
              ) : (
                <p className="inspection-overall-notes inspection-overall-notes--muted">
                  No additional notes provided.
                </p>
              )}
              {inspection.refundInfo && (
                <div
                  className="inspection-room-detail__condition-row"
                  style={{ marginTop: "1rem" }}
                >
                  <span className="inspection-room-detail__condition-label">
                    Security Deposit Refund:
                  </span>
                  <span>${centsToDollars(inspection.refundInfo.amount)}</span>
                </div>
              )}
            </Panel>
          )}

          <Panel>
            <h4 className="inspection-panel-header">
              <Icon name="bx-message-square-edit" /> Your Response
            </h4>
            <div className="tenant-inspection-response">
              <Button
                variant="plain"
                type="button"
                className={`tenant-inspection-response__option ${disputeForm.values.responseType === "acknowledge" ? "tenant-inspection-response__option--selected" : ""}`}
                onClick={() =>
                  disputeForm.setFieldValue("responseType", "acknowledge")
                }
              >
                <Icon name="bx-check-circle" />
                <span>I acknowledge these findings</span>
              </Button>

              <Button
                variant="plain"
                type="button"
                className={`tenant-inspection-response__option ${disputeForm.values.responseType === "dispute" ? "tenant-inspection-response__option--selected tenant-inspection-response__option--dispute" : ""}`}
                onClick={() =>
                  disputeForm.setFieldValue("responseType", "dispute")
                }
              >
                <Icon name="bx-error-circle" />
                <span>I wish to dispute these findings</span>
              </Button>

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
                  disabled={!canSubmitResponse || isSubmittingResponse}
                  loading={isSubmittingResponse}
                  icon={<Icon name="bx-send" />}
                />
              </div>
            </div>
          </Panel>
        </div>
      </SidebarLayout>
    </InspectionPageShell>
  );
}
