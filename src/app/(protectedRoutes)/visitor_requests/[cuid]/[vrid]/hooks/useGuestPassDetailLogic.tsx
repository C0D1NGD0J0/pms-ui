"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, use } from "react";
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

  const [isRevokeOpen, setIsRevokeOpen] = useState(false);
  const detailQueryKey = [`/guest-passes/${cuid}/detail`, vrid];

  const { data: passData, isLoading } = useQuery({
    queryKey: detailQueryKey,
    queryFn: () => guestPassService.getPass(cuid, vrid),
    enabled: !!cuid && !!vrid,
    retry: false,
  });

  const pass: IGuestPass | null = passData?.data ?? null;

  // Stay on the page after revoking so the refreshed pass shows revokedAt/revokedReason
  const revokeMutation = useMutation({
    mutationFn: (reason?: string) =>
      guestPassService.revokePass(cuid, vrid, reason),
    onSuccess: () => {
      setIsRevokeOpen(false);
      openNotification(
        "success",
        "Pass Revoked",
        "Guest pass has been revoked"
      );
      queryClient.invalidateQueries({ queryKey: detailQueryKey });
      queryClient.invalidateQueries({
        queryKey: [`/guest-passes/${cuid}/all`],
      });
      queryClient.invalidateQueries({
        queryKey: [`/guest-passes/${cuid}/expected`],
      });
      queryClient.invalidateQueries({
        queryKey: [`/guest-passes/${cuid}/stats`],
      });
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
    setIsRevokeOpen(true);
  }, []);

  const handleCloseRevoke = useCallback(() => {
    setIsRevokeOpen(false);
  }, []);

  const handleConfirmRevoke = useCallback(
    (reason?: string) => {
      revokeMutation.mutate(reason);
    },
    [revokeMutation]
  );

  const handleBack = useCallback(() => {
    router.push(`/visitor_requests/${cuid}`);
  }, [cuid, router]);

  return {
    cuid,
    vrid,
    pass,
    isLoading,
    isRevoking: revokeMutation.isPending,
    isRevokeOpen,
    handleRevoke,
    handleCloseRevoke,
    handleConfirmRevoke,
    handleBack,
  };
}
