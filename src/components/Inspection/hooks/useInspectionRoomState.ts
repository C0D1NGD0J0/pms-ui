"use client";

import { stripHtml } from "@utils/helpers";
import { useEffect, useState, useRef } from "react";
import {
  InspectionMediaStatus,
  ConditionRating,
  IInspectionRoom,
  IInspection,
} from "@interfaces/inspection.interface";

import {
  computeRoomCondition,
  MAX_DAMAGE_PHOTOS,
  roomNeedsPhotos,
  roomNeedsNotes,
  isRoomDone,
} from "../constants";

interface UseInspectionRoomStateParams {
  inspection: IInspection | undefined;
}

export function useInspectionRoomState({
  inspection,
}: UseInspectionRoomStateParams) {
  const [roomsInitialized, setRoomsInitialized] = useState(false);
  const [rooms, setRooms] = useState<IInspectionRoom[]>([]);
  const [activeRoomIndex, setActiveRoomIndex] = useState(0);
  const [overallCondition, setOverallCondition] = useState("");
  const [overallNotes, setOverallNotes] = useState("");

  const blobUrlsRef = useRef<string[]>([]);
  const pendingFilesRef = useRef<Map<number, File[]>>(new Map());
  const removedMediaRef = useRef<{ roomIndex: number; mediaIndex: number }[]>(
    []
  );

  // Sync rooms from inspection data on first load (recompute conditions)
  useEffect(() => {
    if (inspection?.rooms && !roomsInitialized) {
      const recomputed = inspection.rooms.map((r: IInspectionRoom) => ({
        ...r,
        condition: computeRoomCondition(r.items),
      }));
      setRooms(recomputed);
      setOverallCondition(inspection.overallCondition || "");
      setOverallNotes(inspection.overallNotes?.text || "");
      setRoomsInitialized(true);
    }
  }, [inspection, roomsInitialized]);

  // Revoke blob URLs on unmount
  useEffect(() => {
    return () => {
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // ─── Computed ──────────────────────────────────────────────────────────

  const activeRoom = rooms[activeRoomIndex];
  const completedCount = rooms.filter(isRoomDone).length;
  const allRoomsDone = rooms.length > 0 && completedCount === rooms.length;
  const roomsMissingNotes = rooms.filter(roomNeedsNotes);
  const roomsMissingPhotos = rooms.filter(roomNeedsPhotos);
  const canSubmit =
    allRoomsDone &&
    roomsMissingNotes.length === 0 &&
    roomsMissingPhotos.length === 0;
  const totalPhotos = rooms.reduce((sum, r) => sum + (r.media?.length || 0), 0);
  const itemsRated = rooms.reduce(
    (sum, room) =>
      sum + room.items.filter((i) => i.condition !== ConditionRating.NA).length,
    0
  );

  // ─── Handlers ─────────────────────────────────────────────────────────

  const handleRoomConditionChange = (condition: ConditionRating) => {
    setRooms((prev) => {
      const next = [...prev];
      next[activeRoomIndex] = { ...next[activeRoomIndex], condition };
      return next;
    });
  };

  const handleItemConditionChange = (
    itemIndex: number,
    condition: ConditionRating
  ) => {
    const normalized = condition || ConditionRating.NA;
    setRooms((prev) => {
      const next = [...prev];
      const items = [...next[activeRoomIndex].items];
      items[itemIndex] = { ...items[itemIndex], condition: normalized };
      next[activeRoomIndex] = {
        ...next[activeRoomIndex],
        items,
        condition: computeRoomCondition(items),
      };
      return next;
    });
  };

  const handleNotesChange = (html: string) => {
    setRooms((prev) => {
      const next = [...prev];
      next[activeRoomIndex] = {
        ...next[activeRoomIndex],
        notes: { text: stripHtml(html), html },
      };
      return next;
    });
  };

  const handleFilesChange = (files: File | File[] | null) => {
    if (!files) return;
    const fileList = Array.isArray(files) ? files : [files];
    if (!fileList.length) return;

    const capped = Math.max(
      0,
      MAX_DAMAGE_PHOTOS - (rooms[activeRoomIndex]?.media?.length || 0)
    );
    const accepted = fileList.slice(0, capped);
    if (!accepted.length) return;

    const newMedia = accepted.map((file) => {
      const url = URL.createObjectURL(file);
      blobUrlsRef.current.push(url);
      return {
        url,
        status: InspectionMediaStatus.PENDING,
        uploadedAt: new Date().toISOString(),
        filename: file.name,
      };
    });

    // Store File objects for S3 upload
    const existingFiles = pendingFilesRef.current.get(activeRoomIndex) || [];
    pendingFilesRef.current.set(activeRoomIndex, [
      ...existingFiles,
      ...accepted,
    ]);

    setRooms((prev) => {
      const next = [...prev];
      const existing = next[activeRoomIndex].media || [];
      const media = [...existing, ...newMedia];
      next[activeRoomIndex] = { ...next[activeRoomIndex], media };
      return next;
    });
  };

  const handleRemoveMedia = (mediaIndex: number) => {
    const room = rooms[activeRoomIndex];
    if (!room?.media?.[mediaIndex]) return;

    const item = room.media[mediaIndex];

    // Pending (blob) file — remove from pendingFilesRef and revoke blob URL
    if (item.status === InspectionMediaStatus.PENDING) {
      const pending = pendingFilesRef.current.get(activeRoomIndex) || [];
      const blobIdx = pending.findIndex((f) => f.name === item.filename);
      if (blobIdx >= 0) pending.splice(blobIdx, 1);
      if (item.url?.startsWith("blob:")) URL.revokeObjectURL(item.url);
    } else if (item.key) {
      // S3 file — track for backend deletion
      removedMediaRef.current.push({
        roomIndex: activeRoomIndex,
        mediaIndex,
      });
    }

    setRooms((prev) => {
      const next = [...prev];
      const media = [...(next[activeRoomIndex].media || [])];
      media.splice(mediaIndex, 1);
      next[activeRoomIndex] = { ...next[activeRoomIndex], media };
      return next;
    });
  };

  const handleSelectRoom = (index: number) => {
    setActiveRoomIndex(index);
  };

  const handlePrev = () => {
    if (activeRoomIndex > 0) setActiveRoomIndex(activeRoomIndex - 1);
  };

  const handleNext = () => {
    if (activeRoomIndex < rooms.length - 1) {
      setActiveRoomIndex(activeRoomIndex + 1);
    }
  };

  const getPendingFiles = (): { roomIndex: number; file: File }[] => {
    const result: { roomIndex: number; file: File }[] = [];
    pendingFilesRef.current.forEach((files, roomIndex) => {
      files.forEach((file) => result.push({ roomIndex, file }));
    });
    return result;
  };

  const clearPendingFiles = () => pendingFilesRef.current.clear();

  const getRemovedMedia = () => [...removedMediaRef.current];

  const clearRemovedMedia = () => {
    removedMediaRef.current = [];
  };

  /** Returns rooms with blob-URL media entries stripped out (safe for DB persistence). */
  const getRoomsForSave = (): IInspectionRoom[] =>
    rooms.map((room) => ({
      ...room,
      media: (room.media || []).filter(
        (m) => m.status !== InspectionMediaStatus.PENDING
      ),
    }));

  return {
    rooms,
    activeRoom,
    activeRoomIndex,
    completedCount,
    allRoomsDone,
    canSubmit,
    roomsMissingNotes,
    roomsMissingPhotos,
    totalPhotos,
    itemsRated,
    overallCondition,
    overallNotes,
    setOverallCondition,
    setOverallNotes,
    handleRoomConditionChange,
    handleItemConditionChange,
    handleNotesChange,
    handleFilesChange,
    handleRemoveMedia,
    handleSelectRoom,
    handlePrev,
    handleNext,
    getPendingFiles,
    clearPendingFiles,
    getRemovedMedia,
    clearRemovedMedia,
    getRoomsForSave,
  };
}
