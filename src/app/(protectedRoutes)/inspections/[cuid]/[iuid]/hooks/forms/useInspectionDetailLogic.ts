"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { TimelineItem } from "@components/Timeline/Timeline";
import {
  InspectionStatus,
  ConditionRating,
} from "@interfaces/inspection.interface";

import { useGetInspection } from "../queries";
import {
  useApproveInspection,
  useRejectInspection,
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

  const { data: inspection, isLoading, isError } = useGetInspection(cuid, iuid);

  const approveMutation = useApproveInspection(cuid);
  const rejectMutation = useRejectInspection(cuid);
  const cancelMutation = useCancelInspection(cuid);

  const [activeRoomIndex, setActiveRoomIndex] = useState(0);

  const rooms = inspection?.rooms || [];
  const activeRoom = rooms[activeRoomIndex];

  const roomsCount = rooms.length;
  const itemsRated = rooms.reduce(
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
          desc: "Inspector began the walkthrough",
          completed: inspection.status !== InspectionStatus.SCHEDULED,
        },
        {
          date: inspection.submittedAt || "",
          title: "Report Submitted",
          desc: "Inspection report submitted for review",
          completed: !!inspection.submittedAt,
        },
        {
          date: inspection.approvedAt || "",
          title: "Report Approved",
          desc: "Inspection approved by management",
          completed: !!inspection.approvedAt,
        },
      ]
    : [];

  const canCancel = inspection
    ? inspection.status === InspectionStatus.SCHEDULED ||
      inspection.status === InspectionStatus.IN_PROGRESS
    : false;

  const canApprove = inspection
    ? inspection.status === InspectionStatus.SUBMITTED ||
      inspection.status === InspectionStatus.DISPUTED
    : false;

  const canReject = inspection
    ? inspection.status === InspectionStatus.SUBMITTED
    : false;

  const handleBack = () => {
    router.push(`/inspections/${cuid}`);
  };

  const handleCancel = () => {
    if (!inspection) return;
    cancelMutation.mutate({ iuid: inspection.iuid });
  };

  const handleApprove = () => {
    if (!inspection) return;
    approveMutation.mutate({ iuid: inspection.iuid });
  };

  const handleReject = (reason: string) => {
    if (!inspection) return;
    rejectMutation.mutate({ iuid: inspection.iuid, disputeNotes: reason });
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

  // Return a default empty inspection while loading to avoid breaking the view
  const defaultInspection = {
    _id: "",
    iuid,
    cuid,
    type: "" as any,
    status: "" as any,
    scheduledDate: "",
    rooms: [],
    media: [],
    createdBy: "",
    createdAt: "",
    updatedAt: "",
    leaseId: "",
    propertyId: "",
    inspectorId: "",
    tenantId: "",
  };

  return {
    cuid,
    iuid,
    inspection: inspection || defaultInspection,
    isLoading,
    isError,
    activeRoom,
    activeRoomIndex,
    roomsCount,
    itemsRated,
    timelineItems,
    canCancel,
    canApprove,
    canReject,
    handleBack,
    handleCancel,
    handleApprove,
    handleReject,
    handleSelectRoom,
    handlePrev,
    handleNext,
    handleEdit,
  };
}
