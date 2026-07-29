"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { useEffect, useState, useRef } from "react";
import { roomNeedsNotes, isRoomDone } from "@components/Inspection";
import { useIsMobile } from "@components/Accordion/components/useIsMobile";
import {
  InspectionMediaStatus,
  ConditionRating,
  IInspectionRoom,
} from "@interfaces/inspection.interface";

import { useGetInspection } from "../../../hooks/queries";
import { useSaveInspectionDraft, useSubmitInspection } from "../mutations";

interface InspectionFormLogicParams {
  iuid: string;
}

export function useInspectionFormLogic({ iuid }: InspectionFormLogicParams) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { client, user } = useAuth();
  const cuid = client?.cuid || "";

  const { data: inspection, isLoading, isError } = useGetInspection(cuid, iuid);

  const saveDraftMutation = useSaveInspectionDraft(cuid);
  const submitMutation = useSubmitInspection(cuid);

  const [roomsInitialized, setRoomsInitialized] = useState(false);
  const [rooms, setRooms] = useState<IInspectionRoom[]>([]);
  const [activeRoomIndex, setActiveRoomIndex] = useState(0);
  const [overallCondition, setOverallCondition] = useState("");
  const [overallNotes, setOverallNotes] = useState("");

  const blobUrlsRef = useRef<string[]>([]);

  // Sync rooms from fetched inspection when data first loads
  useEffect(() => {
    if (inspection?.rooms && !roomsInitialized) {
      setRooms(inspection.rooms);
      setOverallCondition(inspection.overallCondition || "");
      setOverallNotes(inspection.overallNotes?.text || "");
      setRoomsInitialized(true);
    }
  }, [inspection, roomsInitialized]);

  const activeRoom = rooms[activeRoomIndex];
  const completedCount = rooms.filter(isRoomDone).length;
  const allRoomsDone = rooms.length > 0 && completedCount === rooms.length;
  const roomsMissingNotes = rooms.filter(roomNeedsNotes);
  const canSubmit = allRoomsDone && roomsMissingNotes.length === 0;

  const totalPhotos = rooms.reduce((sum, r) => sum + (r.media?.length || 0), 0);

  const handleRoomConditionChange = (condition: ConditionRating) => {
    setRooms((prev) => {
      const next = [...prev];
      next[activeRoomIndex] = {
        ...next[activeRoomIndex],
        condition,
      };
      return next;
    });
  };

  const handleItemConditionChange = (
    itemIndex: number,
    condition: ConditionRating
  ) => {
    setRooms((prev) => {
      const next = [...prev];
      const items = [...next[activeRoomIndex].items];
      items[itemIndex] = { ...items[itemIndex], condition };
      next[activeRoomIndex] = { ...next[activeRoomIndex], items };
      return next;
    });
  };

  const handleNotesChange = (notes: string) => {
    setRooms((prev) => {
      const next = [...prev];
      next[activeRoomIndex] = {
        ...next[activeRoomIndex],
        notes: { text: notes.replace(/<[^>]*>/g, "").trim(), html: notes },
      };
      return next;
    });
  };

  const handleFilesChange = (files: File | File[] | null) => {
    if (!files) return;
    const fileList = Array.isArray(files) ? files : [files];
    if (!fileList.length) return;

    const newMedia = fileList.map((file) => {
      const url = URL.createObjectURL(file);
      blobUrlsRef.current.push(url);
      return {
        url,
        status: InspectionMediaStatus.PENDING,
        uploadedAt: new Date().toISOString(),
        uploadedBy: user?.uid || "",
        filename: file.name,
      };
    });

    setRooms((prev) => {
      const next = [...prev];
      const media = [...(next[activeRoomIndex].media || []), ...newMedia];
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

  const handleSaveDraft = () => {
    saveDraftMutation.mutate({
      iuid,
      data: {
        rooms,
        overallCondition: (overallCondition as any) || undefined,
        overallNotes: overallNotes
          ? {
              text: overallNotes.replace(/<[^>]*>/g, "").trim(),
              html: overallNotes,
            }
          : undefined,
      },
    });
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    submitMutation.mutate(
      { iuid },
      {
        onSuccess: () => {
          router.push(`/inspections/${cuid}/${iuid}`);
        },
      }
    );
  };

  // Revoke blob URLs on unmount
  useEffect(() => {
    return () => {
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  return {
    cuid,
    iuid,
    isMobile,
    isLoading,
    isError,
    inspection,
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
  };
}
