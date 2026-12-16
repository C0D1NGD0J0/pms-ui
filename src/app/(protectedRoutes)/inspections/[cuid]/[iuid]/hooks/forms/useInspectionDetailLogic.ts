"use client";

import { useState } from "react";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { formatDate } from "@utils/dateFormatter";
import { useExternalLink } from "@hooks/useExternalLink";
import { canRunAIAnalysis } from "@components/Inspection";
import { TimelineItem } from "@components/Timeline/Timeline";
import {
  InspectionStatus,
  ConditionRating,
  IInspectionRoom,
  IInspectionItem,
} from "@interfaces/inspection.interface";

import { useGetInspection } from "../queries";
import {
  useGenerateInspectionReport,
  useTriggerAIAnalysis,
  useAddInspectionNote,
  useCancelInspection,
} from "../mutations";

interface InspectionDetailLogicParams {
  iuid: string;
}

export function useInspectionDetailLogic({
  iuid,
}: InspectionDetailLogicParams) {
  const router = useRouter();
  const { client } = useAuth();
  const cuid = client?.cuid || "";
  const { openExternal, ExternalLinkModal } = useExternalLink();

  const { data: inspection, isLoading, isError } = useGetInspection(cuid, iuid);

  const cancelMutation = useCancelInspection(cuid);
  const reportMutation = useGenerateInspectionReport(cuid);
  const aiAnalysisMutation = useTriggerAIAnalysis(cuid);
  const noteMutation = useAddInspectionNote(cuid);

  const [activeRoomIndex, setActiveRoomIndex] = useState(0);

  const rooms = inspection?.rooms || [];
  const activeRoom = rooms[activeRoomIndex];

  const roomsCount = rooms.length;
  const itemsRated = rooms.reduce(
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

  const canEdit = inspection
    ? inspection.status === InspectionStatus.SCHEDULED ||
      inspection.status === InspectionStatus.IN_PROGRESS ||
      inspection.status === InspectionStatus.DISPUTED
    : false;

  const canCancel =
    inspection?.status === InspectionStatus.SCHEDULED ||
    inspection?.status === InspectionStatus.IN_PROGRESS;

  const canReview = inspection
    ? inspection.status === InspectionStatus.SUBMITTED ||
      inspection.status === InspectionStatus.DISPUTED
    : false;

  const canApprove = inspection
    ? inspection.status === InspectionStatus.PENDING_REVIEW
    : false;

  const canReject = inspection
    ? inspection.status === InspectionStatus.SUBMITTED
    : false;

  const isPendingTenantResponse =
    inspection?.status === InspectionStatus.PENDING_REVIEW;

  const canGenerateReport = inspection
    ? [
        // Matches the API, which only builds reports for these statuses
        InspectionStatus.SUBMITTED,
        InspectionStatus.APPROVED,
        InspectionStatus.DISPUTED,
      ].includes(inspection.status)
    : false;

  const hasReport = !!(
    inspection?.reportDocument?.status === "active" &&
    inspection.reportDocument.url
  );

  const showAIAnalysis = canRunAIAnalysis(inspection ?? null);

  const handleBack = () => {
    router.push(`/inspections/${cuid}`);
  };

  const handleCancel = () => {
    if (!inspection) return;
    cancelMutation.mutate(
      { iuid: inspection.iuid },
      { onSuccess: () => router.push(`/inspections/${cuid}`) }
    );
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

  const handleEdit = () => {
    router.push(`/inspections/${cuid}/${iuid}/edit`);
  };

  const handleGenerateReport = () => {
    if (!inspection) return;
    if (hasReport) {
      openExternal(inspection.reportDocument!.url);
      return;
    }
    reportMutation.mutate(
      { iuid: inspection.iuid },
      {
        onSuccess: (response) => {
          if (response?.data?.status === "ready" && response.data.url) {
            openExternal(response.data.url);
          }
        },
      }
    );
  };

  const isGeneratingReport = reportMutation.isPending;

  const handleRunAIAnalysis = () => {
    if (!inspection) return;
    aiAnalysisMutation.mutate({ iuid: inspection.iuid });
  };
  const isRunningAIAnalysis = aiAnalysisMutation.isPending;

  const handleAddNote = (note: string, onSuccess?: () => void) => {
    if (!inspection) return;
    noteMutation.mutate({ iuid: inspection.iuid, note }, { onSuccess });
  };

  const isAddingNote = noteMutation.isPending;

  useTour(TourId.INSPECTION_DETAIL, { waitForSelector: ".page-header" });

  return {
    cuid,
    iuid,
    inspection,
    isLoading,
    isError,
    activeRoom,
    activeRoomIndex,
    roomsCount,
    itemsRated,
    timelineItems,
    canEdit,
    canCancel,
    canReview,
    canApprove,
    canReject,
    isPendingTenantResponse,
    canGenerateReport,
    canRunAIAnalysis: showAIAnalysis,
    hasReport,
    isGeneratingReport,
    isRunningAIAnalysis,
    handleRunAIAnalysis,
    handleBack,
    handleCancel,
    isCancelling: cancelMutation.isPending,
    handleSelectRoom,
    handlePrev,
    handleNext,
    handleEdit,
    handleGenerateReport,
    handleAddNote,
    isAddingNote,
    ExternalLinkModal,
  };
}
