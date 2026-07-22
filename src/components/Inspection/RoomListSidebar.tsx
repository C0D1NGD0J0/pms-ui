"use client";

import React from "react";
import { Icon } from "@components/Icon";
import {
  ConditionRating,
  IInspectionRoom,
} from "@interfaces/inspection.interface";

import { CONDITION_STATUS_BADGE, getRoomIcon } from "./constants";

interface RoomListSidebarProps {
  rooms: IInspectionRoom[];
  activeIndex: number;
  onSelect: (index: number) => void;
  readOnly?: boolean;
}

function isRoomDone(room: IInspectionRoom): boolean {
  return (
    room.condition !== ConditionRating.NA ||
    room.items.some((item) => item.condition !== ConditionRating.NA)
  );
}

function getRoomStatus(room: IInspectionRoom): string {
  if (!isRoomDone(room)) return "Not started";

  const ratedCount = room.items.filter(
    (i) => i.condition !== ConditionRating.NA
  ).length;
  const photoCount = room.media?.length || 0;
  const parts: string[] = [];

  if (room.condition !== ConditionRating.NA) {
    parts.push(CONDITION_STATUS_BADGE[room.condition].label);
  }

  if (ratedCount > 0) {
    parts.push(`${ratedCount}/${room.items.length} rated`);
  }

  if (photoCount > 0) {
    parts.push(`${photoCount} photo${photoCount !== 1 ? "s" : ""}`);
  }

  return parts.join(" · ") || "In progress";
}

export function RoomListSidebar({
  rooms,
  activeIndex,
  onSelect,
}: RoomListSidebarProps) {
  const completedCount = rooms.filter(isRoomDone).length;

  return (
    <div className="inspection-room-list">
      <div className="inspection-room-list__header">
        <span>Rooms</span>
        <span className="inspection-room-list__count">
          {completedCount}/{rooms.length}
        </span>
      </div>

      {rooms.map((room, index) => {
        const done = isRoomDone(room);
        const active = index === activeIndex;
        const status = getRoomStatus(room);

        let itemClass = "inspection-room-list__item";
        if (active) itemClass += " inspection-room-list__item--active";
        if (done) itemClass += " inspection-room-list__item--done";

        return (
          <button
            key={`${room.name}-${index}`}
            type="button"
            className={itemClass}
            onClick={() => onSelect(index)}
            aria-current={active ? "true" : undefined}
          >
            <span
              className={`inspection-room-list__icon${done ? " inspection-room-list__icon--done" : ""}`}
            >
              {done ? (
                <Icon name="bx-check" size={14} />
              ) : (
                <Icon name={getRoomIcon(room.name)} size={14} />
              )}
            </span>
            <span className="inspection-room-list__info">
              <span className="inspection-room-list__name">{room.name}</span>
              <span className="inspection-room-list__status">{status}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
