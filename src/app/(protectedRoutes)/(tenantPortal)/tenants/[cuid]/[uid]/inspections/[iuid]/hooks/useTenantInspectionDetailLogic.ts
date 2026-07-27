"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { useEffect, useState } from "react";
import { TimelineItem } from "@components/Timeline/Timeline";
import { roomNeedsNotes, isRoomDone } from "@components/Inspection";
import { useIsMobile } from "@components/Accordion/components/useIsMobile";
import {
  InspectionMediaStatus,
  InspectionStatus,
  ConditionRating,
  IInspectionRoom,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

import { useTenantDisputeForm } from "./forms";
import { useGetTenantInspection } from "./queries";
import {
  useTenantAcknowledgeInspection,
  useTenantDisputeInspection,
  useTenantSubmitInspection,
  useTenantSaveDraft,
} from "./mutations";

// ─── Mode determination ────────────────────────────────────────────────────

export type TenantInspectionMode =
  | "move_in_fill"
  | "move_out_review"
  | "read_only";

export function getInspectionMode(
  inspection: IInspection
): TenantInspectionMode {
  if (
    inspection.type === InspectionType.MOVE_IN &&
    (inspection.status === InspectionStatus.SCHEDULED ||
      inspection.status === InspectionStatus.IN_PROGRESS)
  ) {
    return "move_in_fill";
  }

  if (
    inspection.type === InspectionType.MOVE_OUT &&
    inspection.status === InspectionStatus.SUBMITTED
  ) {
    return "move_out_review";
  }

  return "read_only";
}

// ─── Hook ──────────────────────────────────────────────────────────────────

interface TenantInspectionDetailLogicParams {
  cuid: string;
  uid: string;
  iuid: string;
}

export function useTenantInspectionDetailLogic({
  cuid,
  uid,
  iuid,
}: TenantInspectionDetailLogicParams) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { user } = useAuth();

  const {
    data: inspection,
    isLoading,
    isError,
  } = useGetTenantInspection(cuid, iuid);

  const mode = inspection ? getInspectionMode(inspection) : "read_only";

  // ─── Mutations ─────────────────────────────────────────────────────────
  const saveDraftMutation = useTenantSaveDraft(cuid);
  const submitMutation = useTenantSubmitInspection(cuid);
  const acknowledgeMutation = useTenantAcknowledgeInspection(cuid);
  const disputeMutation = useTenantDisputeInspection(cuid);

  // ─── Move-out review form (Mantine + Zod) ─────────────────────────────
  const { form: disputeForm, canSubmitResponse } = useTenantDisputeForm();

  // ─── Room state (move_in_fill mode uses mutable copy) ──────────────────
  const [roomsInitialized, setRoomsInitialized] = useState(false);
  const [rooms, setRooms] = useState<IInspectionRoom[]>([]);
  const [activeRoomIndex, setActiveRoomIndex] = useState(0);
  const [overallCondition, setOverallCondition] = useState("");
  const [overallNotes, setOverallNotes] = useState("");

  // Sync rooms from query data when it first loads
  useEffect(() => {
    if (inspection?.rooms && !roomsInitialized) {
      setRooms(inspection.rooms);
      setOverallCondition(inspection.overallCondition || "");
      setOverallNotes(inspection.overallNotes?.text || "");
      setRoomsInitialized(true);
    }
  }, [inspection, roomsInitialized]);

  // ─── Computed values ───────────────────────────────────────────────────
  const displayRooms =
    mode === "move_in_fill" ? rooms : inspection?.rooms || [];
  const activeRoom = displayRooms[activeRoomIndex];

  const completedCount = rooms.filter(isRoomDone).length;
  const allRoomsDone = rooms.length > 0 && completedCount === rooms.length;
  const roomsMissingNotes = rooms.filter(roomNeedsNotes);
  const canSubmit =
    allRoomsDone && roomsMissingNotes.length === 0 && !!overallCondition;
  const totalPhotos = displayRooms.reduce(
    (sum, r) => sum + (r.media?.length || 0),
    0
  );

  const itemsRated = displayRooms.reduce(
    (sum, room) =>
      sum + room.items.filter((i) => i.condition !== ConditionRating.NA).length,
    0
  );

  const timelineItems: TimelineItem[] = inspection
    ? [
        {
          date: inspection.createdAt,
          title: "Inspection Scheduled",
          desc: `Scheduled for ${inspection.scheduledDate}`,
          completed: true,
        },
        {
          date: inspection.scheduledDate,
          title: "Inspection Started",
          desc: "Walkthrough began",
          completed: inspection.status !== InspectionStatus.SCHEDULED,
        },
        {
          date: inspection.submittedAt || "",
          title: "Report Submitted",
          desc: "Inspection report submitted",
          completed: !!inspection.submittedAt,
        },
        {
          date: inspection.approvedAt || "",
          title: "Report Approved",
          desc: "Inspection approved",
          completed: !!inspection.approvedAt,
        },
      ]
    : [];

  // ─── Room navigation ──────────────────────────────────────────────────
  const handleSelectRoom = (index: number) => {
    setActiveRoomIndex(index);
  };

  const handlePrev = () => {
    if (activeRoomIndex > 0) setActiveRoomIndex(activeRoomIndex - 1);
  };

  const handleNext = () => {
    // In move_in_fill, allow navigating to rooms.length (overall assessment)
    const maxIndex =
      mode === "move_in_fill" ? rooms.length : displayRooms.length - 1;
    if (activeRoomIndex < maxIndex) {
      setActiveRoomIndex(activeRoomIndex + 1);
    }
  };

  // ─── Move-in fill handlers ────────────────────────────────────────────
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
        notes: { text: notes, html: notes },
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

  const handleSaveDraft = () => {
    saveDraftMutation.mutate({
      iuid,
      data: {
        rooms,
        overallCondition: (overallCondition as ConditionRating) || undefined,
        overallNotes: overallNotes
          ? { text: overallNotes, html: overallNotes }
          : undefined,
      },
    });
  };

  const handleSubmitMoveIn = () => {
    if (!canSubmit) return;
    submitMutation.mutate(
      { iuid },
      {
        onSuccess: () => {
          router.push(`/tenants/${cuid}/${uid}/inspections`);
        },
      }
    );
  };

  // ─── Move-out review handlers ─────────────────────────────────────────
  const handleSubmitResponse = () => {
    const validation = disputeForm.validate();
    if (validation.hasErrors) return;

    const { responseType, disputeNotes } = disputeForm.values;

    if (responseType === "acknowledge") {
      acknowledgeMutation.mutate(
        { iuid },
        {
          onSuccess: () => {
            router.push(`/tenants/${cuid}/${uid}/inspections`);
          },
        }
      );
    } else if (responseType === "dispute") {
      disputeMutation.mutate(
        {
          iuid,
          data: {
            disputeNotes: {
              text: (disputeNotes || "").trim(),
              html: (disputeNotes || "").trim(),
            },
          },
        },
        {
          onSuccess: () => {
            router.push(`/tenants/${cuid}/${uid}/inspections`);
          },
        }
      );
    }
  };

  // ─── Navigation ───────────────────────────────────────────────────────
  const handleBack = () => {
    router.push(`/tenants/${cuid}/${uid}/inspections`);
  };

  // ─── Cleanup blob URLs ────────────────────────────────────────────────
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
    // Common
    cuid,
    uid,
    iuid,
    mode,
    inspection,
    isLoading,
    isError,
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

    // Move-in fill
    rooms,
    completedCount,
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

    // Move-out review (Mantine form)
    disputeForm,
    canSubmitResponse,
    handleSubmitResponse,
  };
}
