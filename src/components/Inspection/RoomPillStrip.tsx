"use client";

import { Icon } from "@components/Icon";
import React, { useEffect, useRef } from "react";
import {
  ConditionRating,
  IInspectionRoom,
} from "@interfaces/inspection.interface";

import { getRoomIcon } from "./constants";

interface RoomPillStripProps {
  rooms: IInspectionRoom[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

function isRoomDone(room: IInspectionRoom): boolean {
  return (
    room.condition !== ConditionRating.NA ||
    room.items.some((item) => item.condition !== ConditionRating.NA)
  );
}

export function RoomPillStrip({
  rooms,
  activeIndex,
  onSelect,
}: RoomPillStripProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  const completedCount = rooms.filter(isRoomDone).length;
  const progressPercent =
    rooms.length > 0 ? Math.round((completedCount / rooms.length) * 100) : 0;

  useEffect(() => {
    if (activeRef.current && stripRef.current) {
      activeRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [activeIndex]);

  return (
    <div className="inspection-pill-strip">
      <div ref={stripRef} className="inspection-pill-strip__pills">
        {rooms.map((room, index) => {
          const done = isRoomDone(room);
          const active = index === activeIndex;
          const name = room.name.replace(/room\s*/i, "").trim() || room.name;

          let pillClass = "inspection-pill-strip__pill";
          if (active) pillClass += " inspection-pill-strip__pill--active";
          else if (done) pillClass += " inspection-pill-strip__pill--done";

          return (
            <button
              key={`${room.name}-${index}`}
              ref={active ? activeRef : undefined}
              type="button"
              className={pillClass}
              onClick={() => onSelect(index)}
              aria-current={active ? "true" : undefined}
            >
              {done && !active ? (
                <Icon name="bx-check" size={12} />
              ) : (
                <Icon name={getRoomIcon(room.name)} size={12} />
              )}
              {name}
            </button>
          );
        })}
      </div>

      <div className="inspection-pill-strip__progress">
        <span className="inspection-pill-strip__progress-label">
          {completedCount}/{rooms.length} complete
        </span>
        <div className="inspection-pill-strip__progress-bar">
          <div
            className="inspection-pill-strip__progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
