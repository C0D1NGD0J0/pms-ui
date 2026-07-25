"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { ChangeEvent, useState, useRef } from "react";
import { useNotification } from "@hooks/useNotification";
import { useMediaCapture } from "@hooks/useMediaCapture";
import { roomNeedsNotes, isRoomDone } from "@components/Inspection";
import { useIsMobile } from "@components/Accordion/components/useIsMobile";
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

function buildMockRooms(): IInspectionRoom[] {
  return [
    {
      name: "Living Room",
      condition: ConditionRating.EXCELLENT,
      notes: "All surfaces clean and undamaged.",
      items: [
        { name: "Walls", condition: ConditionRating.EXCELLENT },
        { name: "Flooring", condition: ConditionRating.GOOD },
        { name: "Windows", condition: ConditionRating.EXCELLENT },
        { name: "Light Fixtures", condition: ConditionRating.GOOD },
        { name: "Outlets", condition: ConditionRating.EXCELLENT },
      ],
      media: [],
    },
    {
      name: "Kitchen",
      condition: ConditionRating.GOOD,
      notes: "Minor wear on countertops. Appliances functional.",
      items: [
        { name: "Countertops", condition: ConditionRating.FAIR },
        { name: "Cabinets", condition: ConditionRating.GOOD },
        { name: "Sink", condition: ConditionRating.GOOD },
        { name: "Appliances", condition: ConditionRating.GOOD },
        { name: "Flooring", condition: ConditionRating.GOOD },
        { name: "Backsplash", condition: ConditionRating.EXCELLENT },
      ],
      media: [],
    },
    {
      name: "Bathroom 1",
      condition: ConditionRating.FAIR,
      notes: "Grout needs resealing around tub.",
      items: [
        { name: "Toilet", condition: ConditionRating.GOOD },
        { name: "Sink/Vanity", condition: ConditionRating.GOOD },
        { name: "Tub/Shower", condition: ConditionRating.FAIR },
        { name: "Tile", condition: ConditionRating.FAIR },
        { name: "Mirror", condition: ConditionRating.EXCELLENT },
      ],
      media: [],
    },
    {
      name: "Bedroom 1",
      condition: ConditionRating.GOOD,
      notes: "Closet door slightly off track.",
      items: [
        { name: "Walls", condition: ConditionRating.GOOD },
        { name: "Flooring", condition: ConditionRating.GOOD },
        { name: "Closet", condition: ConditionRating.FAIR },
        { name: "Windows", condition: ConditionRating.EXCELLENT },
        { name: "Light Fixtures", condition: ConditionRating.GOOD },
      ],
      media: [],
    },
    {
      name: "Bedroom 2",
      condition: ConditionRating.NA,
      notes: "",
      items: [
        { name: "Walls", condition: ConditionRating.NA },
        { name: "Flooring", condition: ConditionRating.NA },
        { name: "Closet", condition: ConditionRating.NA },
        { name: "Windows", condition: ConditionRating.NA },
        { name: "Light Fixtures", condition: ConditionRating.NA },
      ],
      media: [],
    },
    {
      name: "Bedroom 3",
      condition: ConditionRating.NA,
      notes: "",
      items: [
        { name: "Walls", condition: ConditionRating.NA },
        { name: "Flooring", condition: ConditionRating.NA },
        { name: "Closet", condition: ConditionRating.NA },
        { name: "Windows", condition: ConditionRating.NA },
        { name: "Light Fixtures", condition: ConditionRating.NA },
      ],
      media: [],
    },
    {
      name: "Bathroom 2",
      condition: ConditionRating.NA,
      notes: "",
      items: [
        { name: "Toilet", condition: ConditionRating.NA },
        { name: "Sink/Vanity", condition: ConditionRating.NA },
        { name: "Tub/Shower", condition: ConditionRating.NA },
        { name: "Tile", condition: ConditionRating.NA },
      ],
      media: [],
    },
  ];
}

export function useInspectionFormLogic({ iuid }: InspectionFormLogicParams) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { client } = useAuth();
  const cuid = client?.cuid || "";
  const { message } = useNotification();

  const saveDraftMutation = useSaveInspectionDraft(cuid);
  const submitMutation = useSubmitInspection(cuid);

  const [rooms, setRooms] = useState<IInspectionRoom[]>(buildMockRooms);
  const [activeRoomIndex, setActiveRoomIndex] = useState(0);
  const [overallCondition, setOverallCondition] = useState("");
  const [overallNotes, setOverallNotes] = useState("");

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const { handleFileChange, acceptAttr } = useMediaCapture({
    mediaType: "image",
    onReject: (reason: string) => {
      message.error(reason || "File type not supported");
    },
  });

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
      next[activeRoomIndex] = { ...next[activeRoomIndex], notes };
      return next;
    });
  };

  const handlePhotoRemove = (photoIndex: number) => {
    setRooms((prev) => {
      const next = [...prev];
      const media = [...(next[activeRoomIndex].media || [])];
      media.splice(photoIndex, 1);
      next[activeRoomIndex] = { ...next[activeRoomIndex], media };
      return next;
    });
  };

  const handleCameraClick = () => {
    cameraInputRef.current?.click();
  };

  const handleUploadClick = () => {
    galleryInputRef.current?.click();
  };

  const handleCameraCapture = (e: ChangeEvent<HTMLInputElement>) => {
    handleFileChange(e);
    const files = e.target.files;
    if (!files?.length) return;

    setRooms((prev) => {
      const next = [...prev];
      const newMedia = Array.from(files).map((file) => ({
        url: URL.createObjectURL(file),
        status: InspectionMediaStatus.PENDING,
        uploadedAt: new Date().toISOString(),
        uploadedBy: "current-user",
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
        overallNotes: overallNotes || undefined,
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
    cameraInputRef,
    galleryInputRef,
    acceptAttr,
    handleRoomConditionChange,
    handleItemConditionChange,
    handleNotesChange,
    handlePhotoRemove,
    handleCameraClick,
    handleUploadClick,
    handleCameraCapture,
    handleSelectRoom,
    handlePrev,
    handleNext,
    handleSaveDraft,
    handleSubmit,
    setOverallCondition,
    setOverallNotes,
  };
}
