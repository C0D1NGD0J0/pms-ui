"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, use } from "react";
import { guestPassService } from "@services/guestPass";
import { useNotification } from "@hooks/useNotification";
import type { IGuestPass } from "@interfaces/guestPass.interface";

import { mockGuestPasses } from "../../../../../../data/mockGuestPasses";

interface UseGuestPassDetailLogicParams {
  params: Promise<{ cuid: string; vrid: string }>;
}

export function useGuestPassDetailLogic({
  params,
}: UseGuestPassDetailLogicParams) {
  const { cuid, vrid } = use(params);
  const router = useRouter();
  const { openNotification } = useNotification();

  // Mock: find pass by gpuid
  const pass: IGuestPass | null =
    mockGuestPasses.find((p) => p.gpuid === vrid) ?? null;

  const [isRevoking, setIsRevoking] = useState(false);

  const handleRevoke = useCallback(async () => {
    if (!pass) return;
    setIsRevoking(true);
    try {
      await guestPassService.revokePass(cuid, pass.gpuid);
      openNotification(
        "success",
        "Pass Revoked",
        "Guest pass has been revoked"
      );
      router.push(`/visitor_requests/${cuid}`);
    } catch (error: unknown) {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Error",
        err?.response?.data?.message || err?.message || "Failed to revoke pass"
      );
    } finally {
      setIsRevoking(false);
    }
  }, [cuid, pass, router, openNotification]);

  const handleBack = useCallback(() => {
    router.push(`/visitor_requests/${cuid}`);
  }, [cuid, router]);

  return {
    cuid,
    vrid,
    pass,
    isLoading: false,
    isRevoking,
    handleRevoke,
    handleBack,
  };
}
