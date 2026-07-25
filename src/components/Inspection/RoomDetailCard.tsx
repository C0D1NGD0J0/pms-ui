"use client";

import React, { useId } from "react";
import { Icon } from "@components/Icon";
import { StatusBadge } from "@components/Badge/StatusBadge";
import { ImageGallery, MediaItem } from "@components/ImageGallery";
import {
  ConditionRating,
  IInspectionRoom,
} from "@interfaces/inspection.interface";
import {
  CustomDropdown,
  FormLabel,
  TextArea,
  Button,
} from "@components/FormElements";

import {
  CONDITION_RATING_OPTIONS,
  CONDITION_STATUS_BADGE,
  getRoomIcon,
} from "./constants";

interface RoomDetailCardProps {
  room: IInspectionRoom;
  index: number;
  total: number;
  readOnly?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onRoomConditionChange?: (condition: ConditionRating) => void;
  onItemConditionChange?: (
    itemIndex: number,
    condition: ConditionRating
  ) => void;
  onNotesChange?: (notes: string) => void;
  onCameraClick?: () => void;
  onUploadClick?: () => void;
}

export function RoomDetailCard({
  room,
  index,
  total,
  readOnly = false,
  onPrev,
  onNext,
  onRoomConditionChange,
  onItemConditionChange,
  onNotesChange,
  onCameraClick,
  onUploadClick,
}: RoomDetailCardProps) {
  const id = useId();
  const hasPrev = index > 0;
  const hasNext = index < total - 1;
  const notesId = `room-notes-${index}`;

  const needsNotes =
    !readOnly &&
    (room.condition === ConditionRating.FAIR ||
      room.condition === ConditionRating.POOR ||
      room.items.some(
        (i) =>
          i.condition === ConditionRating.FAIR ||
          i.condition === ConditionRating.POOR
      )) &&
    !room.notes?.trim();

  return (
    <div className="inspection-room-detail">
      {/* Header */}
      <div className="inspection-room-detail__header">
        <h3 className="inspection-room-detail__title">
          <Icon name={getRoomIcon(room.name)} size={20} />
          {room.name}
        </h3>
        <div className="inspection-room-detail__nav">
          <Button
            label=""
            renderChildren
            className="inspection-room-detail__nav-btn"
            onClick={onPrev}
            disabled={!hasPrev}
            ariaLabel="Previous room"
            type="button"
          >
            <Icon name="bx-chevron-left" size={18} />
          </Button>
          <span className="inspection-room-detail__nav-label">
            {index + 1} / {total}
          </span>
          <Button
            label=""
            renderChildren
            className="inspection-room-detail__nav-btn"
            onClick={onNext}
            disabled={!hasNext}
            ariaLabel="Next room"
            type="button"
          >
            <Icon name="bx-chevron-right" size={18} />
          </Button>
        </div>
      </div>

      <div className="inspection-room-detail__body">
        {/* Room-level condition */}
        <div className="inspection-room-detail__condition-row">
          <span className="inspection-room-detail__condition-label">
            Room Condition
          </span>
          {readOnly ? (
            <StatusBadge status={CONDITION_STATUS_BADGE[room.condition].status}>
              {CONDITION_STATUS_BADGE[room.condition].label}
            </StatusBadge>
          ) : (
            <CustomDropdown
              id={`room-condition-${id}`}
              options={CONDITION_RATING_OPTIONS}
              value={room.condition}
              onChange={(val) =>
                onRoomConditionChange?.(val as ConditionRating)
              }
              ariaLabel={`${room.name} overall condition`}
              placeholder="Select..."
            />
          )}
        </div>

        {/* Items grid */}
        <div className="inspection-items-grid">
          {room.items.map((item, itemIdx) => (
            <div key={item.name} className="inspection-items-grid__item">
              <span className="inspection-items-grid__name">{item.name}</span>
              {readOnly ? (
                <StatusBadge
                  status={CONDITION_STATUS_BADGE[item.condition].status}
                  size="small"
                >
                  {CONDITION_STATUS_BADGE[item.condition].label}
                </StatusBadge>
              ) : (
                <CustomDropdown
                  id={`item-condition-${id}-${itemIdx}`}
                  options={CONDITION_RATING_OPTIONS}
                  value={item.condition}
                  onChange={(val) =>
                    onItemConditionChange?.(itemIdx, val as ConditionRating)
                  }
                  ariaLabel={`${item.name} condition`}
                  placeholder="Select..."
                />
              )}
            </div>
          ))}
        </div>

        {/* Notes */}
        <div className="inspection-room-detail__notes">
          <FormLabel
            htmlFor={notesId}
            label="Room Notes"
            required={needsNotes}
          />
          {readOnly ? (
            <p className="inspection-room-detail__notes-text">
              {room.notes || "No notes"}
            </p>
          ) : (
            <>
              <TextArea
                id={notesId}
                name={notesId}
                value={room.notes || ""}
                onChange={(e) => onNotesChange?.(e.target.value)}
                placeholder={
                  needsNotes
                    ? "Required — describe the issues found in this room..."
                    : "Add notes about this room..."
                }
                rows={3}
                className={needsNotes ? "input-error" : ""}
              />
              {needsNotes && (
                <span className="inspection-notes-warning">
                  <Icon name="bx-error" size={14} />
                  Items rated Fair or Poor require notes explaining the
                  condition
                </span>
              )}
            </>
          )}
        </div>

        {/* Photos / Media */}
        <div className="inspection-room-detail__photos">
          <FormLabel
            htmlFor={`photos-${index}`}
            label={`Media${room.media?.length ? ` (${room.media.length})` : ""}`}
          />

          {room.media?.length > 0 && (
            <ImageGallery
              layout="grid"
              mediaItems={room.media.map(
                (m): MediaItem => ({
                  url: m.url,
                  filename: m.filename,
                  type: m.url?.match(/\.(mp4|webm|mov)$/i) ? "video" : "image",
                  key: m.key,
                })
              )}
            />
          )}

          {!readOnly && (
            <div className="inspection-room-detail__media-actions">
              <Button
                label="Capture"
                icon={<Icon name="bx-camera" size={18} />}
                className="inspection-camera-btn"
                onClick={onCameraClick}
                type="button"
              />
              <Button
                label="Upload"
                icon={<Icon name="bx-upload" size={18} />}
                className="inspection-upload-btn"
                onClick={onUploadClick}
                type="button"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
