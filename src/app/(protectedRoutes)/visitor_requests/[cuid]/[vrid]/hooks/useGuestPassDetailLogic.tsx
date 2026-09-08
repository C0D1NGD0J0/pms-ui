"use client";

import { useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { getApiErrorMessage } from "@utils/helpers";
import { guestPassService } from "@services/guestPass";
import { useNotification } from "@hooks/useNotification";
import type { IGuestPass } from "@interfaces/guestPass.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

interface UseGuestPassDetailLogicParams {
  params: Promise<{ cuid: string; vrid: string }>;
}

export function useGuestPassDetailLogic({
  params,
}: UseGuestPassDetailLogicParams) {
  const { cuid, vrid } = use(params);
  const router = useRouter();
  const { openNotification } = useNotification();
  const queryClient = useQueryClient();

  // Fetch pass list and find by vpuid (no single-pass endpoint)
  const { data: passesData, isLoading } = useQuery({
    queryKey: [`/guest-passes/${cuid}/detail`, vrid],
    queryFn: () => guestPassService.getMyPasses(cuid),
    enabled: !!cuid && !!vrid,
  });

  const pass: IGuestPass | null =
    (passesData?.data?.passes ?? []).find((p) => p.vpuid === vrid) ?? null;

  const revokeMutation = useMutation({
    mutationFn: () => guestPassService.revokePass(cuid, vrid),
    onSuccess: () => {
      openNotification(
        "success",
        "Pass Revoked",
        "Guest pass has been revoked"
      );
      queryClient.invalidateQueries({
        queryKey: [`/guest-passes/${cuid}`],
      });
      router.push(`/visitor_requests/${cuid}`);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Error",
        getApiErrorMessage(error, "Failed to revoke pass")
      );
    },
  });

  const handleRevoke = useCallback(() => {
    revokeMutation.mutate();
  }, [revokeMutation]);

  const handleBack = useCallback(() => {
    router.push(`/visitor_requests/${cuid}`);
  }, [cuid, router]);

  return {
    cuid,
    vrid,
    pass,
    isLoading,
    isRevoking: revokeMutation.isPending,
    handleRevoke,
    handleBack,
  };
}
