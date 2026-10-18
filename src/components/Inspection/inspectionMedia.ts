import { OptimisticMediaFile } from "@hooks/useOptimisticMedia";
import { IInspectionRoom, IInspection } from "@interfaces/inspection.interface";

/** Room photos picked for the draft, reusing the previews the room grid already shows. */
export const getInspectionMediaFiles = (
  files: { roomIndex: number; file: File; previewUrl?: string }[]
): OptimisticMediaFile[] =>
  files.map(({ roomIndex, file, previewUrl }) => ({
    file,
    previewUrl,
    group: `rooms.${roomIndex}`,
  }));

/** Rooms of the saved inspection returned by the draft save (`{ success, data }`). */
export const getSavedInspectionRooms = (
  response: unknown
): IInspectionRoom[] | undefined => {
  const rooms = (response as { data?: { rooms?: IInspectionRoom[] } })?.data
    ?.rooms;
  return Array.isArray(rooms) ? rooms : undefined;
};

export const mergeSavedInspectionMedia = (
  cached: IInspection,
  response: unknown
): IInspection => {
  const savedRooms = getSavedInspectionRooms(response);
  if (!cached?.rooms || !savedRooms) return cached;
  return {
    ...cached,
    rooms: cached.rooms.map((room, roomIndex) =>
      Array.isArray(savedRooms[roomIndex]?.media)
        ? { ...room, media: savedRooms[roomIndex].media }
        : room
    ),
  };
};
