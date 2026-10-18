import { OptimisticMediaFile } from "@hooks/useOptimisticMedia";
import { ProfileFormValues } from "@validations/profile.validations";

type ProfileAvatar = { url?: string; filename?: string; key?: string };
export type CachedProfile = {
  personalInfo?: { avatar?: ProfileAvatar } & Record<string, unknown>;
} & Record<string, unknown>;

/** New avatar / document picks in the profile form. */
export const getPickedProfileFiles = (
  values: Partial<ProfileFormValues> | null | undefined
): OptimisticMediaFile[] => {
  const avatarFile = values?.personalInfo?.avatar?.file;
  const documentFiles = (values?.documents?.items ?? [])
    .map((item) => (item as { file?: unknown })?.file)
    .filter((file): file is File => file instanceof File)
    .map((file) => ({ file, group: "documents" }));
  return [
    ...(avatarFile instanceof File
      ? [{ file: avatarFile, group: "avatar" }]
      : []),
    ...documentFiles,
  ];
};

/** Saved avatar from the profile update response (`{ success, data: profile }`). */
export const getSavedAvatar = (
  response: unknown
): ProfileAvatar | undefined => {
  const avatar = (
    response as { data?: { personalInfo?: { avatar?: ProfileAvatar } } }
  )?.data?.personalInfo?.avatar;
  return avatar?.url ? avatar : undefined;
};

export const mergeSavedProfileAvatar = (
  cached: CachedProfile,
  response: unknown
): CachedProfile => {
  const avatar = getSavedAvatar(response);
  if (!cached || !avatar) return cached;
  return {
    ...cached,
    personalInfo: { ...cached.personalInfo, avatar },
  };
};
