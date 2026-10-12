import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { getApiErrorMessage } from "@utils/helpers";
import { guestPassService } from "@services/guestPass";
import { useNotification } from "@hooks/useNotification";
import type { IGuestPass } from "@interfaces/guestPass.interface";
import {
  useQueryClient,
  useMutation,
  QueryClient,
} from "@tanstack/react-query";

/** Every guest-pass query for a client (lists, expected, stats, detail) shares this key prefix. */
export const invalidateGuestPassQueries = (
  queryClient: QueryClient,
  cuid: string
) =>
  queryClient.invalidateQueries({
    predicate: ({ queryKey }) =>
      typeof queryKey[0] === "string" &&
      queryKey[0].startsWith(`/guest-passes/${cuid}`),
  });

export function useRevokeGuestPass(cuid: string) {
  const t = useTranslations("guestPass.confirm");
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const [revokeTarget, setRevokeTarget] = useState<IGuestPass | null>(null);

  const revokeMutation = useMutation({
    mutationFn: ({ vpuid, reason }: { vpuid: string; reason?: string }) =>
      guestPassService.revokePass(cuid, vpuid, reason),
    onSuccess: () => {
      setRevokeTarget(null);
      invalidateGuestPassQueries(queryClient, cuid);
      openNotification("success", t("revokedTitle"), t("revokedMessage"));
    },
    onError: (error: unknown) => {
      openNotification(
        "error",
        t("revokeFailedTitle"),
        getApiErrorMessage(error, t("revokeFailed"))
      );
    },
  });

  const { mutate } = revokeMutation;

  const handleRevoke = useCallback((pass: IGuestPass) => {
    setRevokeTarget(pass);
  }, []);

  const handleCloseRevoke = useCallback(() => {
    setRevokeTarget(null);
  }, []);

  const handleConfirmRevoke = useCallback(
    (reason?: string) => {
      if (!revokeTarget) return;
      mutate({ vpuid: revokeTarget.vpuid, reason });
    },
    [revokeTarget, mutate]
  );

  return {
    revokeTarget,
    isRevokeOpen: !!revokeTarget,
    isRevoking: revokeMutation.isPending,
    handleRevoke,
    handleCloseRevoke,
    handleConfirmRevoke,
  };
}
