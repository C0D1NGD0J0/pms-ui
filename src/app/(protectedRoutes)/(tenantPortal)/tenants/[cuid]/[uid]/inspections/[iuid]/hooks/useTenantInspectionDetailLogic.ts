"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { stripHtml } from "@utils/helpers";
import { useRouter } from "next/navigation";
import { formatDate } from "@utils/dateFormatter";
import { TimelineItem } from "@components/Timeline/Timeline";
import { useOptimisticMedia } from "@hooks/useOptimisticMedia";
import { useInspectionRoomState } from "@components/Inspection";
import { useIsMobile } from "@components/Accordion/components/useIsMobile";
import {
  mergeSavedInspectionMedia,
  getInspectionMediaFiles,
  getSavedInspectionRooms,
} from "@components/Inspection/inspectionMedia";
import {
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
  useTenantAddNote,
} from "./mutations";

// ─── Mode determination ────────────────────────────────────────────────────

export type TenantInspectionMode =
  | "move_in_fill"
  | "move_out_fill"
  | "move_out_review"
  | "read_only";

export function getInspectionMode(
  inspection: IInspection
): TenantInspectionMode {
  const isFillable =
    inspection.status === InspectionStatus.SCHEDULED ||
    inspection.status === InspectionStatus.IN_PROGRESS;

  if (inspection.type === InspectionType.MOVE_IN && isFillable) {
    return "move_in_fill";
  }

  if (inspection.type === InspectionType.MOVE_OUT && isFillable) {
    return "move_out_fill";
  }

  if (
    inspection.type === InspectionType.MOVE_OUT &&
    inspection.status === InspectionStatus.PENDING_REVIEW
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
  const noteMutation = useTenantAddNote(cuid);

  // ─── Move-out review form (Mantine + Zod) ─────────────────────────────
  const { form: disputeForm, canSubmitResponse } = useTenantDisputeForm();

  // ─── Room state (shared with PM edit hook) ────────────────────────────
  // Seeds the inspection cache with the saved room media and refetches it (and the list)
  const inspectionMedia = useOptimisticMedia({
    queryKey: ["inspection", cuid, iuid],
    mergeSaved: mergeSavedInspectionMedia,
    invalidateKeys: [["tenant-inspections", cuid]],
  });
  const roomState = useInspectionRoomState({
    inspection,
    pendingMedia: inspectionMedia.pendingMedia,
  });

  // ─── Derived display values ───────────────────────────────────────────
  const isFillMode = mode === "move_in_fill" || mode === "move_out_fill";
  const displayRooms = isFillMode ? roomState.rooms : inspection?.rooms || [];
  const activeRoom = displayRooms[roomState.activeRoomIndex];

  const displayTotalPhotos = isFillMode
    ? roomState.totalPhotos
    : displayRooms.reduce(
        (sum: number, r: IInspectionRoom) => sum + (r.media?.length || 0),
        0
      );

  const displayItemsRated = isFillMode
    ? roomState.itemsRated
    : displayRooms.reduce(
        (sum: number, room: IInspectionRoom) =>
          sum +
          room.items.filter((i) => i.condition !== ConditionRating.NA).length,
        0
      );

  // ─── handleNext override (tenant has a Notes tab after rooms) ─────────
  const handleNext = () => {
    // In fill mode, rooms.length (not length-1) is the Notes tab index
    const maxIndex =
      mode === "move_in_fill"
        ? roomState.rooms.length
        : displayRooms.length - 1;
    if (roomState.activeRoomIndex < maxIndex) {
      roomState.handleSelectRoom(roomState.activeRoomIndex + 1);
    }
  };

  // ─── Timeline ─────────────────────────────────────────────────────────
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
          date: [
            InspectionStatus.PENDING_REVIEW,
            InspectionStatus.APPROVED,
            InspectionStatus.DISPUTED,
          ].includes(inspection.status)
            ? "Reviewed"
            : "Pending",
          title: "PM Review",
          desc: "Property manager reviewed the findings",
          completed: [
            InspectionStatus.PENDING_REVIEW,
            InspectionStatus.APPROVED,
            InspectionStatus.DISPUTED,
          ].includes(inspection.status),
        },
        {
          date: inspection.approvedAt ? fmt(inspection.approvedAt) : "Pending",
          title: "Approved",
          desc: "Inspection finalized",
          completed: !!inspection.approvedAt,
        },
      ]
    : [];

  // ─── Save / Submit handlers ───────────────────────────────────────────
  const buildSaveData = () => {
    const removed = roomState.getRemovedMedia();
    return {
      rooms: roomState.getRoomsForSave(),
      overallCondition:
        (roomState.overallCondition as ConditionRating) || undefined,
      overallNotes: roomState.overallNotes
        ? {
            text: stripHtml(roomState.overallNotes),
            html: roomState.overallNotes,
          }
        : undefined,
      ...(removed.length > 0 && { mediaToRemove: removed }),
    };
  };

  // Saves the draft with the picked files, showing them as uploading until it settles
  const saveDraftWithMedia = async () => {
    const mediaFiles = roomState.getPendingFiles();
    const result = await inspectionMedia.upload(
      getInspectionMediaFiles(mediaFiles),
      () =>
        saveDraftMutation.mutateAsync({
          iuid,
          data: buildSaveData(),
          mediaFiles: mediaFiles.length > 0 ? mediaFiles : undefined,
        })
    );
    roomState.applySavedRooms(getSavedInspectionRooms(result));
    roomState.clearPendingFiles();
    roomState.clearRemovedMedia();
    return result;
  };

  const handleSaveDraft = () => {
    saveDraftWithMedia().catch(() => {
      // Error already handled by saveDraftMutation onError
    });
  };

  const handleSubmitMoveIn = () => {
    if (!roomState.canSubmit) return;

    const mediaFiles = roomState.getPendingFiles();
    if (mediaFiles.length > 0) {
      saveDraftWithMedia()
        .then(() =>
          submitMutation.mutate(
            { iuid },
            {
              onSuccess: () => {
                router.push(`/tenants/${cuid}/${uid}/inspections`);
              },
            }
          )
        )
        .catch(() => {
          // Error already handled by saveDraftMutation onError
        });
    } else {
      submitMutation.mutate(
        { iuid },
        {
          onSuccess: () => {
            router.push(`/tenants/${cuid}/${uid}/inspections`);
          },
        }
      );
    }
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

  // ─── Notes ────────────────────────────────────────────────────────────
  const handleAddNote = (note: string, onSuccess?: () => void) => {
    noteMutation.mutate({ iuid, note }, { onSuccess: () => onSuccess?.() });
  };

  const handleBack = () => {
    router.push(`/tenants/${cuid}/${uid}/inspections`);
  };

  useTour(TourId.TENANT_INSPECTION, {
    waitForSelector: ".inspection-detail-layout__main",
  });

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
    activeRoomIndex: roomState.activeRoomIndex,
    displayRooms,
    itemsRated: displayItemsRated,
    totalPhotos: displayTotalPhotos,
    timelineItems,
    handleSelectRoom: roomState.handleSelectRoom,
    handlePrev: roomState.handlePrev,
    handleNext,
    handleBack,

    // Fill mode
    rooms: roomState.rooms,
    canSubmit: roomState.canSubmit,
    roomsMissingNotes: roomState.roomsMissingNotes,
    roomsMissingPhotos: roomState.roomsMissingPhotos,
    overallCondition: roomState.overallCondition,
    handleRoomConditionChange: roomState.handleRoomConditionChange,
    handleItemConditionChange: roomState.handleItemConditionChange,
    handleNotesChange: roomState.handleNotesChange,
    handleFilesChange: roomState.handleFilesChange,
    handleRemoveMedia: roomState.handleRemoveMedia,
    handleSaveDraft,
    handleSubmitMoveIn,
    isSavingDraft: saveDraftMutation.isPending,
    isSubmittingInspection: submitMutation.isPending,

    // Notes
    handleAddNote,
    isAddingNote: noteMutation.isPending,

    // Move-out review
    disputeForm,
    canSubmitResponse,
    handleSubmitResponse,
    isSubmittingResponse:
      acknowledgeMutation.isPending || disputeMutation.isPending,
  };
}
