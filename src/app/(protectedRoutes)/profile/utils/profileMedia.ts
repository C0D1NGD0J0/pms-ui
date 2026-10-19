import { OptimisticMediaFile } from "@hooks/useOptimisticMedia";

type ProfileAvatar = { url?: string; filename?: string; key?: string };
type SavedProfileResponse = { personalInfo?: { avatar?: ProfileAvatar } };
export type CachedProfile = {
  personalInfo?: { avatar?: ProfileAvatar } & Record<string, unknown>;
} & Record<string, unknown>;
/** Tenant details (`getClientTenant`) carry the avatar as a plain url string. */
export type CachedTenantDetails = {
  profile?: { avatar?: ProfileAvatar | string } & Record<string, unknown>;
} & Record<string, unknown>;

/** The avatar url, whether the record stores the avatar object or just its url. */
export const getAvatarUrl = (avatar?: ProfileAvatar | string | null) =>
  (typeof avatar === "string" ? avatar : avatar?.url) || "";

/** The new avatar pick in a profile form (PM, tenant or vendor). */
export const getPickedProfileFiles = (
  values: { personalInfo?: { avatar?: { file?: unknown } } } | null | undefined
): OptimisticMediaFile[] => {
  const avatarFile = values?.personalInfo?.avatar?.file;
  return avatarFile instanceof File
    ? [{ file: avatarFile, group: "avatar" }]
    : [];
};

/**
 * Saved avatar from a profile or tenant update. Services hand back the saved record
 * (`{ personalInfo: { avatar } }`); the raw body wraps it in `data`.
 */
export const getSavedAvatar = (
  response: unknown
): ProfileAvatar | undefined => {
  const saved = response as
    | (SavedProfileResponse & { data?: SavedProfileResponse })
    | undefined;
  const avatar = (saved?.data ?? saved)?.personalInfo?.avatar;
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

export const mergeSavedTenantAvatar = (
  cached: CachedTenantDetails,
  response: unknown
): CachedTenantDetails => {
  const avatar = getSavedAvatar(response);
  if (!cached?.profile || !avatar) return cached;
  return {
    ...cached,
    profile: { ...cached.profile, avatar: avatar.url },
  };
};
