"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { formatDate } from "@utils/dateFormatter";
import { useEffect, useState, useRef } from "react";
import { TimelineItem } from "@components/Timeline/Timeline";
import { roomNeedsNotes, isRoomDone } from "@components/Inspection";
import { useIsMobile } from "@components/Accordion/components/useIsMobile";
import {
  InspectionMediaStatus,
  InspectionStatus,
  ConditionRating,
  IInspectionRoom,
  IInspectionItem,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

const CONDITION_SCORE: Record<ConditionRating, number> = {
  [ConditionRating.EXCELLENT]: 4,
  [ConditionRating.GOOD]: 3,
  [ConditionRating.FAIR]: 2,
  [ConditionRating.POOR]: 1,
  [ConditionRating.NA]: 0,
};

function computeRoomCondition(items: IInspectionItem[]): ConditionRating {
  const rated = items.filter((i) => i.condition !== ConditionRating.NA);
  if (rated.length === 0) return ConditionRating.NA;
  const avg =
    rated.reduce((sum, i) => sum + CONDITION_SCORE[i.condition], 0) /
    rated.length;
  if (avg >= 3.5) return ConditionRating.EXCELLENT;
  if (avg >= 2.5) return ConditionRating.GOOD;
  if (avg >= 1.5) return ConditionRating.FAIR;
  return ConditionRating.POOR;
}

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

// ─── Strip HTML tags for plain text field ───────────────────────────────────

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").trim();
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

  // Track blob URLs for cleanup (Fix #2: avoids stale closure)
  const blobUrlsRef = useRef<string[]>([]);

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
    (sum: number, r: IInspectionRoom) => sum + (r.media?.length || 0),
    0
  );

  const itemsRated = displayRooms.reduce(
    (sum: number, room: IInspectionRoom) =>
      sum +
      room.items.filter(
        (i: IInspectionItem) => i.condition !== ConditionRating.NA
      ).length,
    0
  );

  const fmt = (d: string) =>
    d ? formatDate(d, { displayFormat: "shortMonth" }) : "Pending";

  const timelineItems: TimelineItem[] = inspection
    ? [
        {
          date: fmt(inspection.createdAt),
          title: "Inspection Scheduled",
          desc: `Scheduled for ${fmt(inspection.scheduledDate)}`,
          completed: true,
        },
        {
          date: fmt(inspection.scheduledDate),
          title: "Inspection Started",
          desc: "Walkthrough began",
          completed: inspection.status !== InspectionStatus.SCHEDULED,
        },
        {
          date: inspection.submittedAt
            ? fmt(inspection.submittedAt)
            : "Pending",
          title: "Report Submitted",
          desc: "Inspection report submitted",
          completed: !!inspection.submittedAt,
        },
        {
          date: inspection.approvedAt ? fmt(inspection.approvedAt) : "Pending",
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

  const handleSaveDraft = () => {
    saveDraftMutation.mutate({
      iuid,
      data: {
        rooms,
        overallCondition: (overallCondition as ConditionRating) || undefined,
        overallNotes: overallNotes
          ? { text: stripHtml(overallNotes), html: overallNotes }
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
  const handleSubmitResponse = disputeForm.onSubmit(
    ({ responseType, disputeNotes }) => {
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
        const html = (disputeNotes || "").trim();
        disputeMutation.mutate(
          {
            iuid,
            data: { disputeNotes: { text: stripHtml(html), html } },
          },
          {
            onSuccess: () => {
              router.push(`/tenants/${cuid}/${uid}/inspections`);
            },
          }
        );
      }
    }
  );

  // ─── Navigation ───────────────────────────────────────────────────────
  const handleBack = () => {
    router.push(`/tenants/${cuid}/${uid}/inspections`);
  };

  // ─── Cleanup blob URLs on unmount ─────────────────────────────────────
  useEffect(() => {
    return () => {
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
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
