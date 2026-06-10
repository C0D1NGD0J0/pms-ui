"use client";
import { AxiosError } from "axios";
import { useCallback, useState } from "react";
import { parseError } from "@src/utils/helpers";
import { invitationService } from "@services/index";
import { useNotification } from "@hooks/useNotification";

const CACHE_PREFIX = "pms_invite_";

function getCacheKey(cuid: string, token: string) {
  return `${CACHE_PREFIX}${cuid}_${token}`;
}

function readCache(cuid: string, token: string) {
  try {
    const raw = sessionStorage.getItem(getCacheKey(cuid, token));
    if (!raw) return null;
    const { data, expiresAt } = JSON.parse(raw);
    if (new Date(expiresAt) > new Date()) return data;
    sessionStorage.removeItem(getCacheKey(cuid, token));
  } catch {
    // sessionStorage unavailable or parse error — ignore
  }
  return null;
}

function writeCache(cuid: string, token: string, data: any, expiresAt: string) {
  try {
    sessionStorage.setItem(
      getCacheKey(cuid, token),
      JSON.stringify({ data, expiresAt })
    );
  } catch {
    // quota exceeded or unavailable — ignore
  }
}

function clearCache(cuid: string, token: string) {
  try {
    sessionStorage.removeItem(getCacheKey(cuid, token));
  } catch {
    // ignore
  }
}

export function useValidateInviteToken() {
  const [isLoading, setIsLoading] = useState(false);
  const { openNotification } = useNotification();

  const validateToken = useCallback(
    async ({ cuid, token }: { cuid: string; token: string }) => {
      const cached = readCache(cuid, token);
      if (cached) return { success: true, ...cached };

      setIsLoading(true);
      try {
        const result = await invitationService.validateInvitationToken(
          cuid,
          token
        );

        const expiresAt = result?.data?.invitation?.expiresAt;
        if (expiresAt) {
          writeCache(cuid, token, result, expiresAt);
        }

        return { success: true, ...result };
      } catch (error) {
        clearCache(cuid, token);

        if (error instanceof AxiosError && error.response?.status === 429) {
          return {
            success: false,
            rateLimited: true,
            data: null,
          };
        }

        const { fieldErrors, message, hasValidationErrors } =
          parseError(error) || {};
        openNotification(
          "error",
          "Validation Failed",
          hasValidationErrors
            ? `${Object.values(fieldErrors || {}).join(", ")}`
            : message
        );
        return {
          success: false,
          data: null,
        };
      } finally {
        setIsLoading(false);
      }
    },
    [openNotification]
  );

  return {
    validateToken,
    isLoading,
  };
}
