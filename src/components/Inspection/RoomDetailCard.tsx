"use client";

import Image from "next/image";
import { Icon } from "@components/Icon";
import React, { useState, useId } from "react";
import { MediaLightbox } from "@components/MediaLightbox";
import { StatusBadge } from "@components/Badge/StatusBadge";
import { ImageGallery, MediaItem } from "@components/ImageGallery";
import { UploadStatusBadge } from "@components/Badge/UploadStatusBadge";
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
  Button,
} from "@components/FormElements";

import {
  MAX_DAMAGE_PHOTOS as MAX_ROOM_PHOTOS,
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
  onRemoveMedia?: (mediaIndex: number) => void;
}

function MediaSection({
  room,
  index,
  readOnly,
  onFilesChange,
  onRemoveMedia,
}: {
  room: IInspectionRoom;
  index: number;
  readOnly: boolean;
  onFilesChange?: (files: File | File[] | null) => void;
  onRemoveMedia?: (mediaIndex: number) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const mediaCount = room.media?.length || 0;
  const hasMedia = mediaCount > 0;

  const mediaItems: MediaItem[] = (room.media || []).map((m) => ({
    url: m.url,
    filename: m.filename,
    type: m.url?.match(/\.(mp4|webm|mov)$/i) ? "video" : ("image" as const),
    key: m.key,
  }));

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
      <Button
        variant="plain"
        type="button"
        className="inspection-media-toggle"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Icon name="bx-camera" size={16} />
        <span>Media{hasMedia ? ` (${mediaCount})` : ""}</span>
        <Icon name={isOpen ? "bx-chevron-up" : "bx-chevron-down"} size={16} />
      </Button>

      {isOpen && (
        <div className="inspection-media-toggle__content">
          {hasMedia && (
            <>
              <div className="inspection-media-grid">
                {room.media.map((m, mediaIdx) => (
                  <div
                    key={m.key ?? m.url ?? mediaIdx}
                    className={`inspection-media-grid__item ${m.uploadStatus ? `is-${m.uploadStatus}` : ""}`}
                  >
                    <Button
                      variant="plain"
                      type="button"
                      className="inspection-media-grid__preview"
                      onClick={() => setLightboxIdx(mediaIdx)}
                      aria-label={`View ${m.filename ?? `photo ${mediaIdx + 1}`}`}
                    >
                      {m.url?.match(/\.(mp4|webm|mov)$/i) ? (
                        <video src={m.url} preload="metadata" />
                      ) : (
                        <Image
                          src={m.url}
                          alt={m.filename ?? `Photo ${mediaIdx + 1}`}
                          fill
                          sizes="80px"
                          style={{ objectFit: "cover" }}
                          unoptimized={m.url?.includes("X-Amz-")}
                        />
                      )}
                    </Button>
                    {m.uploadStatus && (
                      <span className="media-upload-overlay">
                        <UploadStatusBadge status={m.uploadStatus} />
                      </span>
                    )}
                    {onRemoveMedia && (
                      <Button
                        variant="plain"
                        type="button"
                        className="inspection-media-grid__delete"
                        onClick={() => onRemoveMedia(mediaIdx)}
                        aria-label={`Remove ${m.filename ?? `photo ${mediaIdx + 1}`}`}
                      >
                        <Icon name="bx-x" size={14} />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              <MediaLightbox
                items={mediaItems}
                activeIndex={lightboxIdx}
                onClose={() => setLightboxIdx(null)}
                onChange={setLightboxIdx}
              />
            </>
          )}
          <FileInput
            accept="image/*"
            multiImage
            fileType="image"
            maxFiles={MAX_ROOM_PHOTOS - mediaCount}
            onChange={(files) => onFilesChange?.(files)}
            instructionText={`Upload photos of this room (${mediaCount}/${MAX_ROOM_PHOTOS}). JPG, PNG or WEBP (max 5MB each)`}
            disabled={mediaCount >= MAX_ROOM_PHOTOS}
            resetAfterChange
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
  readOnly,
  onPrev,
  onNext,
  onItemConditionChange,
  onNotesChange,
  onFilesChange,
  onRemoveMedia,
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
      <div className="inspection-room-detail__header">
        <h3 className="inspection-room-detail__title">
          <Icon name={getRoomIcon(room.name)} size={20} />
          {room.name}
        </h3>
        <div className="inspection-room-detail__nav">
          <Button
            variant="plain"
            className="inspection-room-detail__nav-btn"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="Previous room"
            type="button"
          >
            <Icon name="bx-chevron-left" size={18} />
          </Button>
          <span className="inspection-room-detail__nav-label">
            {index + 1} / {total}
          </span>
          <Button
            variant="plain"
            className="inspection-room-detail__nav-btn"
            onClick={onNext}
            disabled={!hasNext}
            aria-label="Next room"
            type="button"
          >
            <Icon name="bx-chevron-right" size={18} />
          </Button>
        </div>
      </div>

      <div className="inspection-room-detail__body">
        <div className="inspection-room-detail__condition-row">
          <FormField>
            <FormLabel
              htmlFor={`room-condition-${id}`}
              label="Room Condition"
            />
            <StatusBadge status={CONDITION_STATUS_BADGE[room.condition].status}>
              {CONDITION_STATUS_BADGE[room.condition].label}
            </StatusBadge>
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
          readOnly={readOnly ?? false}
          onFilesChange={onFilesChange}
          onRemoveMedia={onRemoveMedia}
        />
      </div>
    </div>
  );
}
