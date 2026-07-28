"use client";

import { Icon } from "@components/Icon";
import React, { useState, useId } from "react";
import { StatusBadge } from "@components/Badge/StatusBadge";
import { ImageGallery, MediaItem } from "@components/ImageGallery";
import {
  ConditionRating,
  IInspectionRoom,
} from "@interfaces/inspection.interface";
import {
  CustomDropdown,
  RichTextArea,
  FileInput,
  FormField,
  FormLabel,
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
  onFilesChange?: (files: File | File[] | null) => void;
}

function MediaSection({
  room,
  index,
  readOnly,
  onFilesChange,
}: {
  room: IInspectionRoom;
  index: number;
  readOnly: boolean;
  onFilesChange?: (files: File | File[] | null) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const mediaCount = room.media?.length || 0;
  const hasMedia = mediaCount > 0;

  // Read-only with no media — don't show anything
  if (readOnly && !hasMedia) return null;

  // Read-only with media — always show gallery
  if (readOnly) {
    return (
      <div className="inspection-room-detail__photos">
        <FormLabel
          htmlFor={`photos-${index}`}
          label={`Media (${mediaCount})`}
        />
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
      </div>
    );
  }

  // Edit mode — collapsible
  return (
    <div className="inspection-room-detail__photos">
      <button
        type="button"
        className="inspection-media-toggle"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Icon name="bx-camera" size={16} />
        <span>Media{hasMedia ? ` (${mediaCount})` : ""}</span>
        <Icon name={isOpen ? "bx-chevron-up" : "bx-chevron-down"} size={16} />
      </button>

      {isOpen && (
        <div className="inspection-media-toggle__content">
          {hasMedia && (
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
          <FileInput
            accept="image/*"
            multiImage
            fileType="image"
            maxFiles={10}
            onChange={(files) => onFilesChange?.(files)}
            instructionText="Upload photos of this room. JPG, PNG or WEBP (max 5MB each)"
          />
        </div>
      )}
    </div>
  );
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
  onFilesChange,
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
    !room.notes?.text?.trim();

  return (
    <div className="inspection-room-detail">
      {/* Header */}
      <div className="inspection-room-detail__header">
        <h3 className="inspection-room-detail__title">
          <Icon name={getRoomIcon(room.name)} size={20} />
          {room.name}
        </h3>
        <div className="inspection-room-detail__nav">
          <button
            className="inspection-room-detail__nav-btn"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="Previous room"
            type="button"
          >
            <Icon name="bx-chevron-left" size={18} />
          </button>
          <span className="inspection-room-detail__nav-label">
            {index + 1} / {total}
          </span>
          <button
            className="inspection-room-detail__nav-btn"
            onClick={onNext}
            disabled={!hasNext}
            aria-label="Next room"
            type="button"
          >
            <Icon name="bx-chevron-right" size={18} />
          </button>
        </div>
      </div>

      <div className="inspection-room-detail__body">
        {/* Room-level condition */}
        <div className="inspection-room-detail__condition-row">
          <FormField>
            <FormLabel
              htmlFor={`room-condition-${id}`}
              label="Room Condition"
            />
            {readOnly ? (
              <StatusBadge
                status={CONDITION_STATUS_BADGE[room.condition].status}
              >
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
                placeholder="Select condition..."
              />
            )}
          </FormField>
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
          <FormField>
            <FormLabel
              htmlFor={notesId}
              label="Room Notes"
              required={needsNotes}
            />
            {readOnly ? (
              <p className="inspection-room-detail__notes-text">
                {room.notes?.text || "No notes"}
              </p>
            ) : (
              <>
                <RichTextArea
                  id={notesId}
                  name={notesId}
                  value={room.notes?.html || room.notes?.text || ""}
                  onChange={(e) => onNotesChange?.(e.target.value)}
                  placeholder={
                    needsNotes
                      ? "Required — describe the issues found in this room..."
                      : "Add notes about this room..."
                  }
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
          </FormField>
        </div>

        {/* Photos / Media */}
        <MediaSection
          room={room}
          index={index}
          readOnly={readOnly}
          onFilesChange={onFilesChange}
        />
      </div>
    </div>
  );
}
