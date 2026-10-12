"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, use } from "react";
import { guestPassService } from "@services/guestPass";
import { useRevokeGuestPass } from "@hooks/useRevokeGuestPass";
import type { IGuestPass } from "@interfaces/guestPass.interface";

interface UseGuestPassDetailLogicParams {
  params: Promise<{ cuid: string; vrid: string }>;
}

export function useGuestPassDetailLogic({
  params,
}: UseGuestPassDetailLogicParams) {
  const { cuid, vrid } = use(params);
  const router = useRouter();

  const detailQueryKey = useMemo(
    () => [`/guest-passes/${cuid}/detail`, vrid],
    [cuid, vrid]
  );

  const { data: passData, isLoading } = useQuery({
    queryKey: detailQueryKey,
    queryFn: () => guestPassService.getPass(cuid, vrid),
    enabled: !!cuid && !!vrid,
    retry: false,
  });

  const pass: IGuestPass | null = passData?.data ?? null;

  // Stays on the page after revoking so the refreshed pass shows revokedAt/revokedReason
  const revoke = useRevokeGuestPass(cuid);
  const { handleRevoke: openRevoke } = revoke;

  const handleRevoke = useCallback(() => {
    if (pass) openRevoke(pass);
  }, [pass, openRevoke]);

  const handleBack = useCallback(() => {
    router.push(`/visitor_requests/${cuid}`);
  }, [cuid, router]);

  return {
    cuid,
    vrid,
    pass,
    isLoading,
    isRevoking: revoke.isRevoking,
    isRevokeOpen: revoke.isRevokeOpen,
    handleRevoke,
    handleCloseRevoke: revoke.handleCloseRevoke,
    handleConfirmRevoke: revoke.handleConfirmRevoke,
    handleBack,
  };
}
