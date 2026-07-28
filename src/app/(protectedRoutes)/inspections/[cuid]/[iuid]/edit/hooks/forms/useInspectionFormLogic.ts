"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { useEffect, useState } from "react";
import { useIsMobile } from "@components/Accordion/components/useIsMobile";
import {
  roomNeedsNotes,
  buildMockRooms,
  isRoomDone,
} from "@components/Inspection";
import {
  InspectionMediaStatus,
  ConditionRating,
  IInspectionRoom,
  InspectionType,
} from "@interfaces/inspection.interface";

import { useSaveInspectionDraft, useSubmitInspection } from "../mutations";

interface InspectionFormLogicParams {
  iuid: string;
}

export function useInspectionFormLogic({ iuid }: InspectionFormLogicParams) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { client, user } = useAuth();
  const cuid = client?.cuid || "";

  const saveDraftMutation = useSaveInspectionDraft(cuid);
  const submitMutation = useSubmitInspection(cuid);

  const [rooms, setRooms] = useState<IInspectionRoom[]>(buildMockRooms);
  const [activeRoomIndex, setActiveRoomIndex] = useState(0);
  const [overallCondition, setOverallCondition] = useState("");
  const [overallNotes, setOverallNotes] = useState("");

  const activeRoom = rooms[activeRoomIndex];
  const completedCount = rooms.filter(isRoomDone).length;
  const allRoomsDone = completedCount === rooms.length;
  const roomsMissingNotes = rooms.filter(roomNeedsNotes);
  const canSubmit = allRoomsDone && roomsMissingNotes.length === 0;

  const totalPhotos = rooms.reduce((sum, r) => sum + (r.media?.length || 0), 0);

  // Mock inspection metadata
  const inspectionType = InspectionType.MOVE_OUT;
  const propertyTitle = "Oakwood Apartments";
  const unitNumber = "2B";
  const tenantName = "John Smith";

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

    setRooms((prev) => {
      const next = [...prev];
      const newMedia = fileList.map((file) => ({
        url: URL.createObjectURL(file),
        status: InspectionMediaStatus.PENDING,
        uploadedAt: new Date().toISOString(),
        uploadedBy: user?.uid || "",
        filename: file.name,
      }));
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

  // Revoke blob URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      rooms.forEach((room) =>
        room.media?.forEach((m) => {
          if (m.url.startsWith("blob:")) URL.revokeObjectURL(m.url);
        })
      );
    };
  }, []);

  return {
    cuid,
    iuid,
    isMobile,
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
    inspectionType,
    propertyTitle,
    unitNumber,
    tenantName,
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
