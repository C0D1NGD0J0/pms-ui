"use client";

import { useEffect, useRef } from "react";
import { stripHtml } from "@utils/helpers";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { formatDate } from "@utils/dateFormatter";
import { TimelineItem } from "@components/Timeline/Timeline";
import { useOptimisticMedia } from "@hooks/useOptimisticMedia";
import { useInspectionRoomState } from "@components/Inspection";
import { useIsMobile } from "@components/Accordion/components/useIsMobile";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
} from "@interfaces/inspection.interface";
import {
  mergeSavedInspectionMedia,
  getInspectionMediaFiles,
  getSavedInspectionRooms,
} from "@components/Inspection/inspectionMedia";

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

  const isTenant = user?.client?.role === "tenant";
  const isDisputed = inspection?.status === InspectionStatus.DISPUTED;
  const isTenantInspection =
    inspection?.type === InspectionType.MOVE_IN ||
    inspection?.type === InspectionType.MOVE_OUT ||
    !!inspection?.tenantId;

  const isReadOnly = !inspection
    ? true
    : isTenant
      ? false
      : isTenantInspection && !isDisputed;

  const isDraft =
    inspection?.status === InspectionStatus.SCHEDULED ||
    inspection?.status === InspectionStatus.IN_PROGRESS;
  const isTenantDraft = !isTenant && isTenantInspection && isDraft;

  // Auto-redirect PM to detail view when tenant submits (status changes)
  const prevStatusRef = useRef(inspection?.status);
  useEffect(() => {
    if (
      prevStatusRef.current &&
      inspection?.status &&
      prevStatusRef.current !== inspection.status &&
      inspection.status === InspectionStatus.SUBMITTED
    ) {
      router.push(`/inspections/${cuid}/${iuid}`);
    }
    prevStatusRef.current = inspection?.status;
  }, [inspection?.status, cuid, iuid, router]);

  const saveDraftMutation = useSaveInspectionDraft(cuid);
  const submitMutation = useSubmitInspection(cuid);

  // Seeds the inspection cache with the saved room media and refetches it (and the list)
  const inspectionMedia = useOptimisticMedia({
    queryKey: ["inspection", cuid, iuid],
    mergeSaved: mergeSavedInspectionMedia,
    invalidateKeys: [["inspections", cuid]],
  });

  const roomState = useInspectionRoomState({
    inspection,
    pendingMedia: inspectionMedia.pendingMedia,
  });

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
          desc: "Inspector began the walkthrough",
          completed: inspection.status !== InspectionStatus.SCHEDULED,
        },
        {
          date: inspection.submittedAt
            ? fmt(inspection.submittedAt)
            : "Pending",
          title: "Report Submitted",
          desc: "Inspection report submitted for review",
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

  const handleSubmit = () => {
    if (!roomState.canSubmit) return;

    // Upload any pending files before submitting
    const mediaFiles = roomState.getPendingFiles();
    if (mediaFiles.length > 0) {
      saveDraftWithMedia()
        .then(() =>
          submitMutation.mutate(
            { iuid },
            {
              onSuccess: () => {
                router.push(`/inspections/${cuid}/${iuid}`);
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
            router.push(`/inspections/${cuid}/${iuid}`);
          },
        }
      );
    }
  };

  return {
    cuid,
    iuid,
    isMobile,
    isLoading,
    isError,
    isReadOnly,
    isTenantDraft,
    inspection,
    timelineItems,
    ...roomState,
    handleSaveDraft,
    handleSubmit,
    isSavingDraft: saveDraftMutation.isPending,
    isSubmitting: submitMutation.isPending,
  };
}
